module.exports = {
  apps: [
    {
      name: 'mosaic-web',
      cwd: './apps/web',
      script: 'node_modules/next/dist/bin/next',
      args: 'start',
      instances: 1,
      exec_mode: 'fork',
      node_args: '--max-old-space-size=256',
      max_memory_restart: '300M',
      env: { NODE_ENV: 'production', PORT: 3000 },
    },
    {
      name: 'mosaic-api',
      cwd: './apps/api',
      script: 'dist/index.js',
      instances: 2,
      exec_mode: 'cluster',
      node_args: '--max-old-space-size=192',
      max_memory_restart: '250M',
      shutdown_with_message: true,
      env: { NODE_ENV: 'production', PORT: 3001 },
    },
  ],
};
