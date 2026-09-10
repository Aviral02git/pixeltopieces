const fs = require('fs');
let c = fs.readFileSync('E:/pxp/apps/web/src/pages/HomePage.tsx', 'utf8');
c = c.replace(/\?1\.30/g, '&#8377;1.30');
c = c.replace(/\?1\.60/g, '&#8377;1.60');
fs.writeFileSync('E:/pxp/apps/web/src/pages/HomePage.tsx', c, 'utf8');
console.log('Fixed rupee signs in HomePage.tsx');
