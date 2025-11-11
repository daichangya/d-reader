// 最简单的 Content Script 测试
console.log('=== SIMPLE CONTENT SCRIPT LOADED ===');
console.log('Time:', new Date().toISOString());
console.log('URL:', window.location.href);

// 添加一个红色边框来测试
document.body.style.border = '5px solid red';

// 测试 alert
alert('Content Script is working!');

// 测试在页面添加元素
const testDiv = document.createElement('div');
testDiv.style.cssText = `
  position: fixed;
  top: 0;
  left: 0;
  background: red;
  color: white;
  padding: 20px;
  z-index: 999999;
  font-size: 20px;
`;
testDiv.textContent = '✅ Content Script is Working!';
document.body.appendChild(testDiv);

console.log('=== SIMPLE CONTENT SCRIPT END ===');
