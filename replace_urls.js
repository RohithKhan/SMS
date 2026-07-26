const fs = require('fs');
const path = require('path');

function walkDir(dir, callback) {
    fs.readdirSync(dir).forEach(f => {
        let dirPath = path.join(dir, f);
        let isDirectory = fs.statSync(dirPath).isDirectory();
        isDirectory ? walkDir(dirPath, callback) : callback(dirPath);
    });
}

function processFile(filePath) {
    if (!filePath.endsWith('.ts') && !filePath.endsWith('.tsx')) return;
    
    let content = fs.readFileSync(filePath, 'utf8');
    let newContent = content.replace(/(['"`])http:\/\/localhost:8000(.*?)\1/g, '`${process.env.NEXT_PUBLIC_URL}$2`');
    
    // Also catch cases where http://localhost:8000 is inside an existing template string without quotes around the whole thing
    // like `http://localhost:8000/management/get/student/${id}`
    // The previous regex catches it if the boundaries are backticks.
    
    if (content !== newContent) {
        fs.writeFileSync(filePath, newContent, 'utf8');
        console.log(`Updated ${filePath}`);
    }
}

walkDir(path.join(__dirname, 'components'), processFile);
console.log('Done!');
