var tape = require('tape')
var createContext = require('./util/create-context')
var createREGL = require('../regl')

function testVAO (regl, t) {
  var frag = [
    'precision highp float;',
    'void main() {',
    'gl_FragColor = vec4(1, 1, 1, 1);',
    '}'
  ].join('\n')

  var vert = [
    'precision highp float;',
    'attribute vec2 position;',
    'varying vec4 fragColor;',
    'void main() {',
    'gl_Position=vec4(position, 0, 1);',
    'gl_PointSize=1.;',
    '}'
  ].join('\n')

  var baseCommand = {
    frag: frag,
    vert: vert,
    attributes: {
      position: 0
    },
    primitive: 'lines',
    depth: false,
    count: 2
  }

  var vaoHorizontal = [
    [ [-10, 0], [10, 0] ]
  ]
  var vaoVertical = [
    [ [0, -10], [0, 10] ]
  ]

  var vaoHorizontalResource = regl.vao(vaoHorizontal)
  var vaoVerticalResource = regl.vao(vaoVertical)

  var horizontalExpected = [
    0, 0, 0, 0, 0,
    0, 0, 0, 0, 0,
    1, 1, 1, 1, 1,
    0, 0, 0, 0, 0,
    0, 0, 0, 0, 0
  ]
  var verticalExpected = [
    0, 0, 1, 0, 0,
    0, 0, 1, 0, 0,
    0, 0, 1, 0, 0,
    0, 0, 1, 0, 0,
    0, 0, 1, 0, 0
  ]
  var crossExpected = [
    0, 0, 1, 0, 0,
    0, 0, 1, 0, 0,
    1, 1, 1, 1, 1,
    0, 0, 1, 0, 0,
    0, 0, 1, 0, 0
  ]

  function check (body, expected, name) {
    regl.clear({
      color: [0, 0, 0, 0],
      depth: 1
    })
    body()
    var actual = regl.read()
    var actualStr = []
    var exptectedStr = []
    for (var i = 0; i < 5; ++i) {
      for (var j = 0; j < 5; ++j) {
        var ptr = 5 * i + j
        exptectedStr.push(expected[ptr])
        actualStr.push(actual[4 * ptr] ? 1 : 0)
      }
      actualStr.push('\n')
      exptectedStr.push('\n')
    }
    t.equals(actualStr.join(''), exptectedStr.join(''), name)
  }

  var staticScope = regl({
    vao: vaoVertical
  })

  var staticResourceScope = regl({
    vao: vaoVerticalResource
  })

  var dynamicScope = regl({
    vao: regl.prop('vao')
  })

  var drawContext = regl(baseCommand)

  var drawStatic = regl(Object.assign({
    vao: vaoHorizontal
  }, baseCommand))

  var drawStaticResource = regl(Object.assign({
    vao: vaoHorizontalResource
  }, baseCommand))

  var drawDynamic = regl(Object.assign({
    vao: regl.prop('vao')
  }, baseCommand))

  check(function () {
    drawStatic()
  }, horizontalExpected, 'draw/static')

  check(function () {
    drawStaticResource()
  }, horizontalExpected, 'draw/static-resource')

  check(function () {
    drawDynamic({
      vao: vaoVerticalResource
    })
  }, verticalExpected, 'draw/prop')

  t.throws(function () {
    drawDynamic({})
  }, /missing vertex array object/, 'draw/prop missing vao')

  t.throws(function () {
    drawDynamic({ vao: undefined })
  }, /missing vertex array object/, 'draw/prop undefined vao')

  t.doesNotThrow(function () {
    drawDynamic({ vao: null })
  }, 'draw/prop null vao')

  check(function () {
    staticScope(function () {
      drawContext()
    })
  }, verticalExpected, 'draw/scope/static')

  check(function () {
    dynamicScope(
      { vao: vaoHorizontalResource },
      function () {
        drawContext()
      })
  }, horizontalExpected, 'draw/scope/dynamic')

  check(function () {
    drawStatic(1)
  }, horizontalExpected, 'batch/static')

  check(function () {
    drawStaticResource(1)
  }, horizontalExpected, 'batch/static-resource')

  check(function () {
    drawDynamic([
      { vao: vaoVerticalResource },
      { vao: vaoHorizontalResource }
    ])
  }, crossExpected, 'batch/prop')

  t.throws(function () {
    drawDynamic([{}])
  }, /missing vertex array object/, 'batch/prop missing vao')

  t.throws(function () {
    drawDynamic([{ vao: undefined }])
  }, /missing vertex array object/, 'batch/prop undefined vao')

  t.doesNotThrow(function () {
    drawDynamic([{ vao: null }])
  }, 'batch/prop null vao')

  var invalidVAOs = {
    'array': vaoVertical,
    'buffer': regl.buffer(vaoVertical[0]),
    'number': 1,
    'false': false
  }
  Object.keys(invalidVAOs).forEach(function (name) {
    var props = { vao: invalidVAOs[name] }

    t.throws(function () {
      drawDynamic(props)
    }, /invalid vertex array object/, 'draw/prop invalid vao: ' + name)

    t.throws(function () {
      drawDynamic([props])
    }, /invalid vertex array object/, 'batch/prop invalid vao: ' + name)

    t.throws(function () {
      dynamicScope(props, function () {})
    }, /invalid vertex array object/, 'scope/prop invalid vao: ' + name)
  })

  check(function () {
    staticScope(function () {
      drawContext(1)
    })
  }, verticalExpected, 'batch/scope/static')

  check(function () {
    staticResourceScope(function () {
      drawContext(1)
    })
  }, verticalExpected, 'batch/scope/static-resource')

  check(function () {
    dynamicScope(
      { vao: vaoHorizontalResource },
      function () {
        drawContext(1)
      })
  }, horizontalExpected, 'batch/scope/dynamic')

  // the first two vertices are a vertical line, the last two are horizontal
  var drawOffset = regl(Object.assign({}, baseCommand, {
    attributes: {
      position: {
        buffer: regl.buffer([ [0, -10], [0, 10], [-10, 0], [10, 0] ]),
        offset: 16
      }
    }
  }))

  check(function () {
    drawOffset()
  }, horizontalExpected, 'attribute offset')

  check(function () {
    drawDynamic({ vao: vaoVerticalResource })
  }, verticalExpected, 'draw vao after attribute offset')

  check(function () {
    drawOffset()
  }, horizontalExpected, 'attribute offset restored after vao')
}

tape('vao - extension', function (t) {
  var gl = createContext(5, 5)
  var regl
  try {
    regl = createREGL({
      gl: gl,
      extensions: [ 'oes_vertex_array_object' ]
    })
  } catch (e) {
    t.pass('extension not supported')
    createContext.destroy(gl)
    t.end()
    return
  }

  testVAO(regl, t)

  regl.destroy()
  t.equals(gl.getError(), 0, 'error ok')
  createContext.destroy(gl)
  t.end()
})

tape('vao - emulation', function (t) {
  var gl = createContext(5, 5)
  var regl = createREGL(gl)

  testVAO(regl, t)

  regl.destroy()
  t.equals(gl.getError(), 0, 'error ok')
  createContext.destroy(gl)
  t.end()
})

function testVAOConstants (gl, regl, t) {
  var base = {
    frag: 'precision mediump float; varying vec4 c; void main() { gl_FragColor = c; }',
    vert: 'precision mediump float; attribute vec2 position; attribute vec4 color; varying vec4 c; void main() { c = color; gl_Position = vec4(position, 0, 1); }',
    depth: { enable: false },
    count: 3
  }
  var RED = [255, 0, 0, 255]
  var GREEN = [0, 255, 0, 255]
  var BLUE = [0, 0, 255, 255]
  var WHITE = [255, 255, 255, 255]
  var position = regl.buffer([[-4, -4], [4, -4], [0, 4]])
  var white = regl.buffer([[1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1]])

  function constantVAO (r, g, b) {
    return regl.vao([{ buffer: position }, { x: r, y: g, z: b, w: 1 }])
  }
  var green = constantVAO(0, 1, 0)
  var blue = constantVAO(0, 0, 1)

  var drawVAO = regl(Object.assign({
    attributes: { position: 0, color: 1 },
    vao: regl.prop('vao')
  }, base))
  var drawConstant = regl(Object.assign({
    attributes: { position: position, color: { constant: [1, 0, 0, 1] } }
  }, base))
  var drawBuffer = regl(Object.assign({
    attributes: { position: position, color: white }
  }, base))

  function check (draw, expected, name) {
    regl.clear({ color: [0, 0, 0, 0] })
    draw()
    t.same([].slice.call(regl.read(), 0, 4), expected, name)
  }
  function drawGreen () { drawVAO({ vao: green }) }
  function drawBlue () { drawVAO({ vao: blue }) }

  check(drawGreen, GREEN, 'vao constant')
  check(drawBlue, BLUE, 'second vao constant')
  check(drawGreen, GREEN, 'first vao constant again')
  check(drawConstant, RED, 'command constant after vao')
  check(drawGreen, GREEN, 'vao constant after command constant')
  check(drawConstant, RED, 'command constant restored after vao')
  check(drawBuffer, WHITE, 'buffer attribute')
  check(drawGreen, GREEN, 'vao constant after buffer attribute')
  check(drawConstant, RED, 'command constant after buffer and vao')
  check(function () {
    drawVAO([{ vao: green }, { vao: blue }])
  }, BLUE, 'batch of vaos')
  check(drawConstant, RED, 'command constant after batch')
  constantVAO(0, 1, 1)
  check(drawConstant, RED, 'command constant after creating a vao')
  green([{ buffer: position }, { x: 0, y: 0, z: 1, w: 1 }])
  check(drawGreen, BLUE, 'updated vao constant')
  check(drawConstant, RED, 'command constant after updating a vao')
  check(drawBuffer, WHITE, 'buffer attribute again')
  for (var i = 0; i < 4; ++i) {
    gl.vertexAttrib4f(i, 0, 1, 1, 1)
  }
  regl._refresh()
  check(drawConstant, RED, 'command constant after refresh')
}

;[false, true].forEach(function (nativeVAO) {
  tape('vao - constant attributes (' + (nativeVAO ? 'extension' : 'emulation') + ')', function (t) {
    var gl = createContext(4, 4)
    var regl
    try {
      regl = createREGL({ gl: gl, extensions: nativeVAO ? ['oes_vertex_array_object'] : [] })
    } catch (e) {
      t.pass('extension not supported')
      createContext.destroy(gl)
      t.end()
      return
    }

    testVAOConstants(gl, regl, t)

    regl.destroy()
    t.equals(gl.getError(), 0, 'error ok')
    createContext.destroy(gl)
    t.end()
  })
})

function testVAODivisor (regl, t) {
  var base = {
    frag: 'precision mediump float; void main() { gl_FragColor = vec4(1); }',
    vert: 'precision mediump float; attribute vec2 position, offset; void main() { gl_Position = vec4(position + offset, 0, 1); }',
    depth: { enable: false },
    count: 3
  }
  var position = regl.buffer([[-0.8, -0.8], [0.8, -0.8], [0, 0.8]])
  var zero = regl.buffer([[0, 0], [0, 0], [0, 0]])
  var shifted = regl.buffer([[0, 0], [0.25, 0], [0, 0.25]])
  var instancedVAO = regl.vao([{ buffer: position }, { buffer: zero, divisor: 1 }])
  var ordinaryVAO = regl.vao([{ buffer: position }, { buffer: shifted }])
  var drawInstanced = regl(Object.assign({
    attributes: { position: 0, offset: 1 },
    vao: instancedVAO,
    instances: 1
  }, base))
  var drawVAO = regl(Object.assign({
    attributes: { position: 0, offset: 1 },
    vao: ordinaryVAO
  }, base))
  var drawOrdinary = regl(Object.assign({
    attributes: { position: position, offset: shifted }
  }, base))
  var drawConstant = regl(Object.assign({
    attributes: { position: position, offset: { constant: [0, 0] } }
  }, base))
  var drawUpdatedVAO = regl(Object.assign({
    attributes: { position: 0, offset: 1 },
    vao: ordinaryVAO,
    instances: 1
  }, base))

  function render (draw) {
    regl.clear({ color: [0, 0, 0, 0] })
    draw()
    return regl.read()
  }
  function samePixels (a, b) {
    return a.every(function (pixel, index) { return pixel === b[index] })
  }
  var expected = render(drawVAO)
  var actualInstanced = render(drawInstanced)
  t.notOk(samePixels(actualInstanced, expected), 'instanced geometry differs from ordinary geometry')
  t.ok(samePixels(render(drawOrdinary), expected), 'previously unbound ordinary attributes after instanced VAO')
  render(drawInstanced)
  t.ok(samePixels(render(drawVAO), expected), 'VAO with divisor zero after instanced VAO')
  render(drawInstanced)
  t.ok(samePixels(render(drawOrdinary), expected), 'previously bound ordinary attributes after instanced VAO')
  render(drawConstant)
  render(drawInstanced)
  t.ok(samePixels(render(drawOrdinary), expected), 'constant attribute restored before ordinary buffer')
  ordinaryVAO([{ buffer: position }, { buffer: shifted, divisor: 1 }])
  t.notOk(samePixels(render(drawUpdatedVAO), expected), 'updated VAO uses nonzero divisor')
  ordinaryVAO([{ buffer: position }, { x: 0, y: 0 }])
  t.ok(samePixels(render(drawVAO), actualInstanced), 'updated VAO uses constant attribute')
  ordinaryVAO([{ buffer: position }, { buffer: shifted }])
  t.ok(samePixels(render(drawVAO), expected), 'updating same VAO resets divisor to zero')
}

;[false, true].forEach(function (nativeVAO) {
  tape('vao - reset instanced attribute divisor (' + (nativeVAO ? 'extension' : 'emulation') + ')', function (t) {
    var gl = createContext(32, 32)
    var regl
    var extensions = ['angle_instanced_arrays']
    if (nativeVAO) extensions.push('oes_vertex_array_object')
    try {
      regl = createREGL({ gl: gl, extensions: extensions })
    } catch (e) {
      t.pass('extension not supported')
      createContext.destroy(gl)
      t.end()
      return
    }

    testVAODivisor(regl, t)

    regl.destroy()
    t.equals(gl.getError(), 0, 'error ok')
    createContext.destroy(gl)
    t.end()
  })
})
