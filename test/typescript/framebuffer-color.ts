import REGL = require('../../regl')

declare const regl: REGL.Regl

// Reinitializing or attaching a face of a cube does not guarantee a Texture2D.
const color: REGL.Texture2D | REGL.TextureCube | REGL.Renderbuffer =
  regl.framebuffer().color[0]
const cubeColor: REGL.TextureCube = regl.framebufferCube().color[0]
const faceColor: typeof color = regl.framebufferCube().faces[0].color[0]

