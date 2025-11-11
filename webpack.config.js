const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const CopyWebpackPlugin = require('copy-webpack-plugin');

module.exports = (env, argv) => {
  // 根据环境设置模式，但始终确保不使用 eval
  const isProduction = argv.mode === 'production';
  
  return {
    mode: isProduction ? 'production' : 'development',
    entry: {
      background: './src/background.ts',
      content: './src/content-new.ts',
      'plugin-manager': './src/plugin-manager.ts'
    },
    output: {
      path: path.resolve(__dirname, 'dist'),
      filename: '[name].js',
      clean: true
    },
    // 重要：禁用所有可能使用 eval 的 source map 模式
    // Chrome 扩展的 CSP 不允许使用 eval()
    // 即使是在开发模式下，也不能使用 eval 相关的 source map
    devtool: false, // 完全禁用 source map，避免 CSP 违规
    resolve: {
      extensions: ['.ts', '.js']
    },
    watch: true, // 关键：监听文件变化自动重新编译
    watchOptions: {
      ignored: /node_modules/,
    },
    module: {
      rules: [
        {
          test: /\.ts$/,
          use: 'ts-loader',
          exclude: /node_modules/
        },
        {
          test: /\.css$/,
          use: [MiniCssExtractPlugin.loader, 'css-loader']
        }
      ]
    },
    plugins: [
      new HtmlWebpackPlugin({
        template: './src/plugin-manager.html',
        filename: 'plugin-manager.html',
        chunks: ['plugin-manager']
      }),
      new MiniCssExtractPlugin({
        filename: '[name].css'
      }),
      new CopyWebpackPlugin({
        patterns: [
          {
            from: 'src/styles',
            to: 'styles'
          },
          {
            from: 'src/manifest.json',
            to: 'manifest.json'
          },
          {
            from: 'src/icons',
            to: 'icons'
          }
        ]
      })
    ],
    optimization: {
      // 重要：禁用代码分割，避免 CSP 违规
      // Chrome 扩展的 content script 必须是一个单独的文件
      // 动态导入会导致代码分割，产生多个 chunk 文件，这些文件会被 CSP 阻止加载
      splitChunks: false, // 禁用代码分割
      // 确保不使用 eval 相关的优化
      minimize: isProduction,
      minimizer: []
    },
    // 重要：确保 webpack 不会在代码中插入 eval
    // 这会影响所有可能使用 eval 的地方
    performance: {
      hints: false
    }
  };
};
