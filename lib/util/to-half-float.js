var pool = require('./pool')

var FLOAT = new Float32Array(1)
var INT = new Uint32Array(FLOAT.buffer)

var GL_UNSIGNED_SHORT = 5123

// Round a 24-bit mantissa (implicit bit included) right by `shift`
// bits, to nearest, ties to even.
function roundShift (mantissa, shift) {
  if (shift >= 25) {
    return 0
  }
  var result = mantissa >> shift
  var remainder = mantissa & ((1 << shift) - 1)
  var halfway = 1 << (shift - 1)
  if (remainder > halfway || (remainder === halfway && (result & 1))) {
    result += 1
  }
  return result
}

module.exports = function convertToHalfFloat (array) {
  var ushorts = pool.allocType(GL_UNSIGNED_SHORT, array.length)

  for (var i = 0; i < array.length; ++i) {
    if (isNaN(array[i])) {
      ushorts[i] = 0xffff
    } else if (array[i] === Infinity) {
      ushorts[i] = 0x7c00
    } else if (array[i] === -Infinity) {
      ushorts[i] = 0xfc00
    } else {
      FLOAT[0] = array[i]
      var x = INT[0]

      var sgn = (x >>> 31) << 15
      var exp = ((x << 1) >>> 24) - 127
      var frac = x & ((1 << 23) - 1)

      if (exp > 15) {
        // round overflow to +/- Infinity
        ushorts[i] = sgn + 0x7c00
      } else if (exp < -14) {
        // denormals (and values too small to represent, which round to 0);
        // a result of 0x400 is the smallest normal, encoded as-is
        ushorts[i] = sgn + roundShift(frac + (1 << 23), -1 - exp)
      } else {
        // a mantissa that rounds up to 0x800 carries into the exponent,
        // reaching 0x7c00 (Infinity) for values >= 65520
        ushorts[i] = sgn + ((exp + 15) << 10) + roundShift(frac + (1 << 23), 13) - (1 << 10)
      }
    }
  }

  return ushorts
}
