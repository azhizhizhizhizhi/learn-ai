module.exports = {
  apps: [{
    name: 'bid-ai-server',
    cwd: '/var/www/your-project/server',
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
