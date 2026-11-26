
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const width = 512;
const height = 512;

const imageData = ctx.createImageData(width, height);
const pixels = imageData.data;
ctx.imageSmoothingEnabled = false;

function clamp(num, min, max){
    if(num < min){
        num = min
    } else if(num > max){
        num = max
    }
    return num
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

function pointInTriangle(point, a, b, c){
    sideAB = pointOnRightSideOfLine(a, b, point)
    sideBC = pointOnRightSideOfLine(b, c, point)
    sideCA = pointOnRightSideOfLine(c, a, point)
    return sideAB == sideBC && sideBC == sideCA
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
    constructor(pointa, pointb, pointc){
        this.a = pointa
        this.b = pointb
        this.c = pointc
    }
}




function nextFrame() {
    return new Promise(resolve => requestAnimationFrame(resolve));
}

triangelist = []



async function render() {

    while (true) {
        let r = Math.random();
        let g = Math.random();
        let blue = Math.random();

        let pointA = new vec2(Math.random() * width, Math.random() * height);
        let pointB = new vec2(Math.random() * width, Math.random() * height);
        let pointC = new vec2(Math.random() * width, Math.random() * height);

        let minX = Math.min(pointA.x, pointB.x, pointC.x)
        let minY = Math.min(pointA.y, pointB.y, pointC.y)
        let maxX = Math.max(pointA.x, pointB.x, pointC.x)
        let maxY = Math.max(pointA.y, pointB.y, pointC.y)

        //Bounding box
        let blockStartX = clamp(minX, 0, width - 1)
        let blockStartY = clamp(minY, 0, height - 1)
        let blockEndX = clamp(maxX, 0, width - 1)
        let blockEndY = clamp(maxY, 0, height - 1)


        let triangleobj = new triangle(pointA, pointB, pointC);

        for (let y = blockStartY; y <= blockEndY; y++) {
            for (let x = blockStartX; x <= blockEndX; x++) {
                if (pointInTriangle(new vec2(x, y), triangleobj.a, triangleobj.b, triangleobj.c)) {
                    paintpixel(x, y, new vec3(r, g, blue));
                }
            }
        }
        ctx.putImageData(imageData,0,0);
        await nextFrame();
    }
}

function paintpixel(x, y, color) {
    let index = (y * width + x) * 4;

    pixels[index] = color.x * 255;
    pixels[index + 1] = color.y * 255;
    pixels[index + 2] = color.z * 255;
    pixels[index + 3] = 255;
}

render();
