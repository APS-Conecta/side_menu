module.exports = {
  scss: {
    test: /\.scss$/,
    use: ['style-loader', 'css-loader', 'sass-loader'],
  },
  css: {
    test: /\.css$/,
    use: ['style-loader', 'css-loader'],
  },
  vue: {
    test: /\.vue$/,
    loader: 'vue-loader',
  },
  js: {
    test: /\.js$/,
    loader: 'babel-loader',
    exclude: /node_modules/,
  },
  assets: {
    test: /\.(png|jpe?g|gif|svg|woff2?|eot|ttf)$/,
    type: 'asset/inline',
  },
}
