const https = require('https');
const fs = require('fs');
const path = require('path');

const libsDir = path.join(__dirname, '..', 'libs');

if (!fs.existsSync(libsDir)) {
  fs.mkdirSync(libsDir, { recursive: true });
}

const downloadFile = (url, destPath) => {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(destPath);
    https.get(url, (response) => {
      if (response.statusCode === 301 || response.statusCode === 302) {
        downloadFile(response.headers.location, destPath)
          .then(resolve)
          .catch(reject);
        return;
      }
      response.pipe(file);
      file.on('finish', () => {
        file.close();
        console.log(`下载完成: ${destPath}`);
        resolve();
      });
    }).on('error', (err) => {
      fs.unlink(destPath, () => {});
      reject(err);
    });
  });
};

const main = async () => {
  console.log('开始下载前端依赖库...');
  
  try {
    await downloadFile(
      'https://unpkg.com/vue@3/dist/vue.global.prod.js',
      path.join(libsDir, 'vue.global.js')
    );
    
    await downloadFile(
      'https://unpkg.com/axios/dist/axios.min.js',
      path.join(libsDir, 'axios.min.js')
    );
    
    console.log('\n所有依赖下载完成！');
  } catch (error) {
    console.error('下载失败:', error.message);
    process.exit(1);
  }
};

main();
