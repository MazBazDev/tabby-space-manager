const path = require('path')

module.exports = (env, argv) => {
  const mode = argv.mode || 'production'

  return {
    target: 'node',
    entry: 'src/index.ts',
    devtool: mode === 'production' ? false : 'source-map',
    context: __dirname,
    mode,
    output: {
      path: path.resolve(__dirname, 'dist'),
      filename: 'index.js',
      pathinfo: mode !== 'production',
      libraryTarget: 'umd',
      devtoolModuleFilenameTemplate: 'webpack-tabby-space-manager:///[resource-path]',
    },
    resolve: {
      modules: ['.', 'src', 'node_modules'].map(x => path.join(__dirname, x)),
      extensions: ['.ts', '.js'],
    },
    module: {
      rules: [
        {
          test: /\.ts$/,
          loader: 'ts-loader',
          options: {
            configFile: path.resolve(__dirname, 'tsconfig.json'),
          },
        },
        { test: /\.scss/, use: ['style-loader', 'css-loader', 'sass-loader'] },
        { test: /\.pug$/, use: ['apply-loader', 'pug-loader'] },
      ],
    },
    externals: [
      'fs',
      'ngx-toastr',
      /^rxjs/,
      /^@angular/,
      /^@ng-bootstrap/,
      /^tabby-/,
    ],
  }
}
