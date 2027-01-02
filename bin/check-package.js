// Runs at the end of `prepack`, so that `npm pack` and `npm publish` fail
// instead of producing a package without working dist files.

var fs = require('fs')
var path = require('path')

var ROOT = path.join(__dirname, '..')
var pkg = require('../package.json')

var SCRIPTS = [
  'dist/regl.js',
  'dist/regl.unchecked.js',
  'dist/regl.min.js'
]
var REQUIRED = SCRIPTS.concat([
  'dist/regl.js.map',
  'dist/regl.d.ts',
  pkg.main,
  pkg.types
])

var errors = []

REQUIRED.forEach(function (file) {
  var fullPath = path.join(ROOT, file)
  if (!fs.existsSync(fullPath) || fs.statSync(fullPath).size === 0) {
    errors.push(file + ' is missing or empty')
  }
})

if (!errors.length) {
  SCRIPTS.forEach(function (file) {
    try {
      if (typeof require(path.join(ROOT, file)) !== 'function') {
        errors.push(file + ' does not export a function')
      }
    } catch (e) {
      errors.push(file + ' failed to load: ' + e.message)
    }
  })
}

if (errors.length) {
  console.error('Refusing to pack ' + pkg.name + '@' + pkg.version + ':\n  ' + errors.join('\n  '))
  process.exit(1)
}

console.log('Package check passed for ' + pkg.name + '@' + pkg.version)
