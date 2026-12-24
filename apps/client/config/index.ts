import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from '@tarojs/cli';

export default defineConfig<'webpack5'>(async (merge) => {
  const realFoodsDir = path.resolve(__dirname, '..', 'public', 'real-foods');
  const hasRealFoods =
    fs.existsSync(realFoodsDir) &&
    fs.readdirSync(realFoodsDir).some((f) => /\.(jpe?g|png|webp)$/i.test(f));
  const coreCompileInclude = [
    path.resolve(__dirname, '../../../packages/core'),
    (filename: string) => /@wholefood[\\/]core/.test(filename),
  ];

  const baseConfig = {
    projectName: 'nutriscope',
    date: '2026-12-20',
    designWidth: 750,
    deviceRatio: {
      640: 2.34 / 2,
      750: 1,
      375: 2,
      828: 1.81 / 2,
    },
    sourceRoot: 'src',
    outputRoot: process.env.TARO_ENV === 'h5' ? 'dist/h5' : 'dist/weapp',
    plugins: [
      '@tarojs/plugin-framework-react',
      '@tarojs/plugin-platform-weapp',
      '@tarojs/plugin-platform-h5',
    ],
    defineConstants: {},
    copy: {
      patterns:
        process.env.TARO_ENV === 'h5'
          ? [
              { from: 'public/manifest.json', to: 'dist/h5/manifest.json' },
              { from: 'public/icon.svg', to: 'dist/h5/icon.svg' },
              ...(hasRealFoods
                ? [{ from: 'public/real-foods', to: 'dist/h5/real-foods' }]
                : []),
            ]
          : [],
      options: {},
    },
    framework: 'react',
    compiler: {
      type: 'webpack5',
      prebundle: {
        enable: false,
      },
    },
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
    cache: {
      enable: false,
    },
    mini: {
      compile: {
        include: coreCompileInclude,
      },
      postcss: {
        pxtransform: {
          enable: true,
          config: {},
        },
        url: {
          enable: true,
          config: {
            limit: 1024,
          },
        },
        cssModules: {
          enable: false,
          config: {
            namingPattern: 'module',
            generateScopedName: '[name]__[local]___[hash:base64:5]',
          },
        },
      },
      webpackChain(chain: any) {
        chain.resolve.set('extensionAlias', { '.js': ['.ts', '.tsx', '.js'] });
      },
    },
    h5: {
      compile: {
        include: coreCompileInclude,
      },
      publicPath: './',
      staticDirectory: 'static',
      router: {
        mode: 'hash',
      },
      output: {
        filename: 'js/[name].[hash:8].js',
        chunkFilename: 'js/[name].[chunkhash:8].js',
      },
      miniCssExtractPluginOption: {
        ignoreOrder: true,
        filename: 'css/[name].[hash].css',
        chunkFilename: 'css/[name].[chunkhash].css',
      },
      postcss: {
        pxtransform: {
          enable: true,
          config: {
            // Keep H5 readable inside centered mobile-first datasheet max-width container
            maxRootSize: 22,
            minRootSize: 16,
          },
        },
        autoprefixer: {
          enable: true,
          config: {},
        },
        cssModules: {
          enable: false,
          config: {
            namingPattern: 'module',
            generateScopedName: '[name]__[local]___[hash:base64:5]',
          },
        },
      },
      webpackChain(chain: any) {
        chain.resolve.set('extensionAlias', { '.js': ['.ts', '.tsx', '.js'] });
        chain.optimization.splitChunks({
          chunks: 'all',
          cacheGroups: {
            nutritionData: {
              name: 'nutrition-data',
              test: /[\\/]src[\\/](data|services)[\\/]|[\\/]packages[\\/]core[\\/]/,
              priority: 30,
              enforce: true,
              reuseExistingChunk: true,
            },
          },
        });
      },
    },
  };

  if (process.env.NODE_ENV === 'development') {
    return merge({}, baseConfig, {
      env: { NODE_ENV: '"development"' },
      logger: { quiet: false, stats: true },
    });
  }

  return merge({}, baseConfig, {
    env: { NODE_ENV: '"production"' },
    logger: { quiet: false, stats: true },
  });
});
