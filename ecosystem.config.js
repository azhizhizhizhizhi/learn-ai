module.exports = {
  apps: [{
    name: 'zhao-ai-server',
    cwd: '/var/www/zhao-ai/learn-ai/server',
    script: 'npm',
    args: 'run start',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      PORT: 3001
    }
  }]
};
