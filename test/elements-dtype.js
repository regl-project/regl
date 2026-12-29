var tape = require('tape')
var wrapElementsState = require('../lib/elements')

function createElementsState () {
  var gl = {
    bufferData: function () {},
    bindBuffer: function () {}
  }
  var bufferState = {
    create: function () {
      var buffer = function () {}
      buffer._buffer = {
        bind: function () {},
        destroy: function () {}
      }
      return buffer
    }
  }
  return wrapElementsState(
    gl,
    { oes_element_index_uint: true },
    bufferState,
    { elementsCount: 0 })
}

tape('elements - buffer dtype without data', function (t) {
  var state = createElementsState()
  var GL_UNSIGNED_BYTE = 5121
  var GL_UNSIGNED_SHORT = 5123
  var GL_UNSIGNED_INT = 5125

  var uint16 = state.create({ type: 'uint16', count: 3 })
  t.equals(uint16._elements.type, GL_UNSIGNED_SHORT, 'uint16 elements type')
  t.equals(uint16._elements.buffer.dtype, GL_UNSIGNED_SHORT, 'uint16 buffer dtype')

  var uint32 = state.create({ type: 'uint32', count: 3 })
  t.equals(uint32._elements.type, GL_UNSIGNED_INT, 'uint32 elements type')
  t.equals(uint32._elements.buffer.dtype, GL_UNSIGNED_INT, 'uint32 buffer dtype')

  var defaultType = state.create({ count: 3 })
  t.equals(defaultType._elements.type, GL_UNSIGNED_BYTE, 'default elements type')
  t.equals(defaultType._elements.buffer.dtype, GL_UNSIGNED_BYTE, 'default buffer dtype')

  t.end()
})
