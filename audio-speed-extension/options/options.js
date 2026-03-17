/**
 * 设置页面的逻辑
 */

// 页面加载时恢复设置
document.addEventListener('DOMContentLoaded', function() {
  restoreOptions();
  
  document.getElementById('saveBtn').addEventListener('click', saveOptions);
  document.getElementById('resetBtn').addEventListener('click', resetOptions);

  // Update speed value display
  document.getElementById('preferredSpeed').addEventListener('input', function() {
    document.getElementById('preferredSpeedValue').textContent = this.value;
  });
  document.getElementById('lastCustomSpeed').addEventListener('input', function() {
    document.getElementById('lastCustomSpeedValue').textContent = this.value;
  });
});

function restoreOptions() {
  chrome.storage.sync.get({
    enabled: true,
    preferredSpeed: 1.0,
    lastCustomSpeed: 1.5
  }, function(items) {
    document.getElementById('enabled').checked = items.enabled;
    document.getElementById('preferredSpeed').value = items.preferredSpeed;
    document.getElementById('preferredSpeedValue').textContent = items.preferredSpeed;
    document.getElementById('lastCustomSpeed').value = items.lastCustomSpeed;
    document.getElementById('lastCustomSpeedValue').textContent = items.lastCustomSpeed;
  });
}

function saveOptions() {
  const enabled = document.getElementById('enabled').checked;
  const preferredSpeed = document.getElementById('preferredSpeed').value;
  const lastCustomSpeed = document.getElementById('lastCustomSpeed').value;
  
  chrome.storage.sync.set({
    enabled: enabled,
    preferredSpeed: parseFloat(preferredSpeed),
    lastCustomSpeed: parseFloat(lastCustomSpeed)
  }, function() {
    const status = document.getElementById('status');
    status.textContent = '设置已保存！';
    status.className = 'status success';
    status.style.display = 'block';
    
    setTimeout(function() {
      status.style.display = 'none';
    }, 3000);
  });
}

function resetOptions() {
  chrome.storage.sync.set({
    enabled: true,
    preferredSpeed: 1.0,
    lastCustomSpeed: 1.5
  }, function() {
    restoreOptions();
    const status = document.getElementById('status');
    status.textContent = '已恢复默认设置！';
    status.className = 'status success';
    status.style.display = 'block';
    
    setTimeout(function() {
      status.style.display = 'none';
    }, 3000);
  });
}