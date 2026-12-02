
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const fpscounter = document.getElementById("framecounter");
const width = 512;
const height = 512;
dorender = true

const imageData = ctx.createImageData(width, height);
console.log(imageData)
const pixels = imageData.data;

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
    }
    subtract(othervector){
        return new vec2(this.x - othervector.x, this.y - othervector.y)
    }
}

function pointOnRightSideOfLine(point, aVector, bVector){
    ap = point.subtract(aVector)
    abPerp = bVector.subtract(aVector)
    abPerp.rotateclockwise();
    return ap.getdotproduct(abPerp) > 0
}

function edgeFunction(a, b, p) {
    return (p.x - a.x) * (b.y - a.y) - (p.y - a.y) * (b.x - a.x);
}

function pointInTriangle(point, a, b, c){
    let w0 = edgeFunction(a, b, point)
    let w1 = edgeFunction(b, c, point)
    let w2 = edgeFunction(c, a, point)

    let area = edgeFunction(a, b, c);
    
    if(area === 0) return false;

    if (area > 0){
        return w0 >= 0 && w1 >= 0 && w2 >= 0;
    } else {
        return w0 <= 0 && w1 <= 0 && w2 <= 0;
    }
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




function nextFrame() {
    return new Promise(resolve => requestAnimationFrame(resolve));
}

triangles = [
    new triangle(new vec2(50, 50), new vec2(50, 200), new vec2(200, 200), new vec3(0.5, 0.5, 0.5)),
    new triangle(new vec2(50, 50), new vec2(200, 50), new vec2(200, 200), new vec3(0.4, 0.4, 0.4))
]



async function render() {
    while (dorender) {
        for(triangleobj of triangles){

            let pointA = triangleobj.a
            let pointB = triangleobj.b
            let pointC = triangleobj.c

            
            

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

                    if (pointInTriangle(p, triangleobj.a, triangleobj.b, triangleobj.c)) {
                        paintpixel(x, y, triangleobj.color);
                    }
                }
            }
            imageData.data.set(pixels)
            ctx.putImageData(imageData,0,0);
            console.log(imageData)
            
        }
        framesthissecond += 1
        await nextFrame();
    }
}

function paintpixel(x, y, color) {
    if(x < 0 || x >= width || y < 0 || y >= width){
        return
    }


    let index = (y * width + x) * 4;

    pixels[index] = color.x * 255;
    pixels[index + 1] = color.y * 255;
    pixels[index + 2] = color.z * 255;
    pixels[index + 3] = 255;
    
    console.log("Modified Pixel at " + String(index))
    
}

render();
