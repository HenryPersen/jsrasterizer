

const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const fpscounter = document.getElementById("framecounter");
const width = 1280;
const height = 720;
const fov = 90;
const fovrad = fov * Math.PI / 180

let depthbuffer = new Float32Array(width * height)

dorender = true

const imageData = ctx.createImageData(width, height);
console.log(imageData)
const pixels = imageData.data;


async function loadOBJ(path, modelindex) {
    const response = await fetch(path);
    const objText = await response.text()

    convertOBJ(objText, modelindex)
    return objText;
}

let models = [
]

class model{
    constructor(points, cols){
        this.points = points
        this.cols = cols
        this.transform = new transform()
    }
}


function clamp(num, min, max){
    if(num < min){
        num = min
    } else if(num > max){
        num = max
    }
    return num
}

let fps = 0
let framesthissecond = 0

function checkfps(){
    fps = framesthissecond
    fpscounter.innerHTML = "FPS: " + String(fps)
    framesthissecond = 0
}

var fpsinterval = setInterval(checkfps, 1000);


function stoprender(){
    clearInterval(fpsinterval)
    dorender = false
}

class vec2{
    constructor(x, y){
        this.x = x
        this.y = y
    }
    getdotproduct(othervector){
        return this.x * othervector.x + this.y * othervector.y
    }
    rotateclockwise(){
        let newx = this.y
        let newy = -this.x
        this.x = newx
        this.y = newy

        return this
    }
    subtract(othervector){
        return new vec2(this.x - othervector.x, this.y - othervector.y)
    }
}

function edgeFunction(a, b, p) {
    return (p.x - a.x) * (b.y - a.y) - (p.y - a.y) * (b.x - a.x);
}

function pointInTriangle(point, a, b, c){

    let w0 = SignedTriangleArea(a, b, point);
    let w1 = SignedTriangleArea(b, c, point);
    let w2 = SignedTriangleArea(c, a, point);
    let area = w0 + w1 + w2;

    if(Math.abs(area) < 0.000001) {
        return null;
    }

    let weightA = w1 / area;
    let weightB = w2 / area;
    let weightC = w0 / area;
    if(weightA < -0.000001 ||
        weightB < -0.000001 ||
        weightC < -0.000001) {
        return null;
    }

    return {
        a: weightA,
        b: weightB,
        c: weightC
    };
}

class vec3{
    constructor(x, y, z){
        this.x = x
        this.y = y
        this.z = z
    }
    getdotproduct(othervector){
        return this.x * othervector.x + this.y * othervector.y + this.z * othervector.z
    }
}


class triangle{
    constructor(pointa, pointb, pointc, color){
        this.a = pointa
        this.b = pointb
        this.c = pointc
        this.color = color
    }
}

class transform{
    constructor(){
        this.yaw = 0
        this.pitch = 0
        this.tilt = 0
        this.position = new vec3(0, 0, 0)
    }
    ToWorldPoint(p){
        let BasisVectors = this.GetBasisVectors()
        let ihat = BasisVectors[0]
        let jhat = BasisVectors[1]
        let khat = BasisVectors[2]
        
        let tvector = this.TransformVector(ihat, jhat, khat, p)
        //console.log(new vec3(tvector.x + this.position.x, tvector.y + this.position.y, tvector.z + this.position.z))
        return new vec3(tvector.x + this.position.x, tvector.y + this.position.y, tvector.z + this.position.z);
    }

    GetBasisVectors(){

        // Yaw
        let ihat_yaw = new vec3(Math.cos(this.yaw), 0, Math.sin(this.yaw))
        let jhat_yaw = new vec3(0, 1, 0)
        let khat_yaw = new vec3(-Math.sin(this.yaw), 0, Math.cos(this.yaw));

        // Pitch
        let ihat_pitch = new vec3(1, 0, 0);
        let jhat_pitch = new vec3(0, Math.cos(this.pitch), -Math.sin(this.pitch));
        let khat_pitch = new vec3(0, Math.sin(this.pitch), Math.cos(this.pitch))

        // Yaw and Pitch Combined
        let ihat = this.TransformVector(ihat_yaw, jhat_yaw, khat_yaw, ihat_pitch)
        let jhat = this.TransformVector(ihat_yaw, jhat_yaw, khat_yaw, jhat_pitch)
        let khat = this.TransformVector(ihat_yaw, jhat_yaw, khat_yaw, khat_pitch)

        return [ihat, jhat, khat];
    }

    TransformVector(ihat, jhat, khat, v){
        return new vec3(
            v.x * ihat.x + v.y * jhat.x + v.z * khat.x,
            v.x * ihat.y + v.y * jhat.y + v.z * khat.y,
            v.x * ihat.z + v.y * jhat.z + v.z * khat.z

        );
    }
}


function convertOBJ(objstring, modelindex) {

    let allPoints = [];
    let trianglePoints = [];

    let objarray = objstring.split(/\r?\n/);

    for (let i = 0; i < objarray.length; i++) {

        let line = objarray[i].trim();

        if (line.startsWith("v ")) {

            let axes = line.split(/\s+/).slice(1).map(Number);

            allPoints.push(new vec3(
                axes[0],
                axes[1],
                axes[2]
            ));

        }

        else if (line.startsWith("f ")) {

            let faceIndexGroups = line.split(/\s+/).slice(1);

            let facePoints = faceIndexGroups.map(group => {

                let index = parseInt(group.split("/")[0]);

                // Support negative OBJ indices too
                if (index < 0) {
                    index = allPoints.length + index;
                } else {
                    index -= 1;
                }

                return allPoints[index];

            });

            // Triangulate the face using a triangle fan takk chattern
            for (let j = 1; j < facePoints.length - 1; j++) {

                trianglePoints.push(facePoints[0]);
                trianglePoints.push(facePoints[j]);
                trianglePoints.push(facePoints[j + 1]);

            }
        }
    }

    let triangleCols = [];

    for (let i = 0; i < trianglePoints.length / 3; i++) {
        triangleCols[i] = new vec3(
            Math.random(),
            Math.random(),
            Math.random()
        );
    }

    models[modelindex] = new model(trianglePoints, triangleCols);

    return trianglePoints;
}

function SignedTriangleArea(a, b, c){
    ac = new vec2(a.x - c.x, a.y - c.y)
    abPerp = new vec2(b.x - a.x, b.y - a.y)
    abPerp = abPerp.rotateclockwise()
    return ac.getdotproduct(abPerp) / 2;
}


function VertexToScreen(vertex, transform, numpixels){

    vertex_world = transform.ToWorldPoint(vertex);

    screenHeight_world = Math.tan(fovrad / 2) * 2;
    pixelsPerWorldUnit = numpixels.y / screenHeight_world / vertex_world.z;
    
    pixelOffset = new vec2(vertex_world.x * pixelsPerWorldUnit, 
        vertex_world.y * pixelsPerWorldUnit);
    return new vec3(numpixels.x / 2 + pixelOffset.x,
        numpixels.y / 2 - pixelOffset.y,
        vertex_world.z
    );
}



function nextFrame() {
    return new Promise(resolve => requestAnimationFrame(resolve));
}

triangles = [
]

async function start() {
    await loadOBJ("./static/models/radio.obj", 0)
    //await loadOBJ("./static/models/gascan.obj", 1)
    models[0].transform.position = new vec3(0, 0, -6)
    //models[1].transform.position = new vec3(-3, 2, -3)
    render()
}

async function render() {
    let screensize = new vec2(width, height)
    while (dorender) {
        depthbuffer.fill(Infinity)
        pixels.fill(0);

        for(modelobj of models){
            modelobj.transform.yaw -= 0.01
            modelobj.transform.pitch -= 0.01
            let addedpos = new vec3(0, 0, 0)
            modelobj.transform.position.x += addedpos.x
            modelobj.transform.position.y += addedpos.y
            modelobj.transform.position.z += addedpos.z
            for(let i = 0; i < modelobj.points.length; i += 3){
                
                let pointA = VertexToScreen(modelobj.points[i], modelobj.transform, screensize)
                let pointB = VertexToScreen(modelobj.points[i+1], modelobj.transform, screensize)
                let pointC = VertexToScreen(modelobj.points[i+2], modelobj.transform, screensize)
                
                

                let minX = Math.min(pointA.x, pointB.x, pointC.x)
                let minY = Math.min(pointA.y, pointB.y, pointC.y)
                let maxX = Math.max(pointA.x, pointB.x, pointC.x)
                let maxY = Math.max(pointA.y, pointB.y, pointC.y)

                //Bounding box
                let blockStartX = Math.max(0, Math.floor(minX))
                let blockStartY = Math.max(0, Math.floor(minY))
                let blockEndX = Math.min(width, Math.ceil(maxX))
                let blockEndY = Math.min(height, Math.ceil(maxY))

                for (let y = blockStartY; y < blockEndY; y++) {
                    for (let x = blockStartX; x < blockEndX; x++) {

                        let p = new vec2(x + 0.5, y + 0.5);

                        let weights = pointInTriangle(
                            p,
                            new vec2(pointA.x, pointA.y),
                            new vec2(pointB.x, pointB.y),
                            new vec2(pointC.x, pointC.y)
                        );

                        if (weights === null) {
                            continue;
                        }

                        let invZ =
                            weights.a / pointA.z +
                            weights.b / pointB.z +
                            weights.c / pointC.z;

                        paintpixel(x, y, invZ, modelobj.cols[i/3]);
                    }
                }
            }
            imageData.data.set(pixels)
            ctx.putImageData(imageData,0,0);
            framesthissecond += 1
            await nextFrame();
        }
    }
}

function paintpixel(x, y, z, color) {
    if(x < 0 || x >= width || y < 0 || y >= width){
        return
    }

    let index = y * width + x;

    if (z >= depthbuffer[index]){
        return;
    }
    depthbuffer[index] = z

    let pixelindex = index * 4

    pixels[pixelindex] = color.x * 255;
    pixels[pixelindex + 1] = color.y * 255;
    pixels[pixelindex + 2] = color.z * 255;
    pixels[pixelindex + 3] = 255;
    
}

start();

