// What the shader needs before it can draw: the program, a full-screen triangle, the mark and the palette.
import { MARK_PATHS } from "../Avatar";
import { FRAG, VERT } from "./shader";

const TEXTURE_PX = 512;
const MARK_BOX = { w: 3024, h: 3000 };
const FULL_SCREEN_TRIANGLE = [-1, -1, 3, -1, -1, 3];

export type Uniform = (name: string) => WebGLUniformLocation | null;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

function startProgram(gl: WebGLRenderingContext) {
  const vertex = compile(gl, gl.VERTEX_SHADER, VERT);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  const program = gl.createProgram();
  if (!vertex || !fragment) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  return program;
}

function drawFullScreen(gl: WebGLRenderingContext, program: WebGLProgram) {
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(FULL_SCREEN_TRIANGLE), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
}

/** The mark drawn once: outer shape in red, inner shape in green. */
function paintMark() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEXTURE_PX;
  const paint = canvas.getContext("2d");
  if (!paint) return null;
  paint.scale(TEXTURE_PX / MARK_BOX.w, TEXTURE_PX / MARK_BOX.h);
  paint.globalCompositeOperation = "lighter";
  ["#f00", "#0f0"].forEach((colour, i) => { paint.fillStyle = colour; paint.fill(new Path2D(MARK_PATHS[i])); });
  return canvas;
}

function loadMark(gl: WebGLRenderingContext, mark: HTMLCanvasElement) {
  const texture = gl.createTexture();
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mark);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

/** Any CSS colour (hex, rgb(), color-mix()) as shader channels from 0 to 1: the browser paints one pixel of it. */
function toRgb(colour: string): [number, number, number] {
  const pixel = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!pixel) return [0, 0, 0];
  pixel.fillStyle = colour;
  pixel.fillRect(0, 0, 1, 1);
  const [r, g, b] = pixel.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
}

function loadPalette(gl: WebGLRenderingContext, canvas: HTMLCanvasElement, uniform: Uniform) {
  const style = getComputedStyle(canvas);
  const set = (name: string, token: string) => gl.uniform3f(uniform(name), ...toRgb(style.getPropertyValue(token)));
  set("bg", "--ground");
  set("c1", "--atlas-accent");
  set("c2", "--text");
}

/** Sets the canvas up; null when WebGL cannot draw it, and the static dots stay. */
export function prepareScene(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", { antialias: false, powerPreference: "low-power" });
  if (!gl || gl.isContextLost()) return null;
  const program = startProgram(gl);
  const mark = paintMark();
  if (!program || !mark) return null;
  const uniform: Uniform = (name) => gl.getUniformLocation(program, name);
  drawFullScreen(gl, program);
  loadMark(gl, mark);
  gl.uniform1i(uniform("logo"), 0);
  loadPalette(gl, canvas, uniform);
  return { gl, uniform };
}
