// File Share Hub - Main Application Logic

const uploadBox = document.getElementById('uploadBox');
const fileInput = document.getElementById('fileInput');
const fileList = document.getElementById('fileList');
const viewer = document.getElementById('viewer');
const viewerContent = document.getElementById('viewerContent');

// Storage key
const STORAGE_KEY = 'fileShareHub_files';

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    setupUploadHandlers();
    loadFiles();
});

// ===== UPLOAD HANDLERS =====
function setupUploadHandlers() {
    uploadBox.addEventListener('click', () => fileInput.click());
    uploadBox.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadBox.style.background = '#f0f2ff';
    });
    uploadBox.addEventListener('dragleave', () => {
        uploadBox.style.background = '#f8f9ff';
    });
    uploadBox.addEventListener('drop', handleDrop);
    fileInput.addEventListener('change', handleFileSelect);
}

function handleDrop(e) {
    e.preventDefault();
    uploadBox.style.background = '#f8f9ff';
    const files = e.dataTransfer.files;
    processFiles(files);
}

function handleFileSelect(e) {
    const files = e.target.files;
    processFiles(files);
    fileInput.value = ''; // Reset input
}

function processFiles(files) {
    for (let file of files) {
        // Check file size (max 50MB)
        if (file.size > 50 * 1024 * 1024) {
            alert(`File "${file.name}" is too large (max 50MB)`);
            continue;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            const fileData = {
                id: Date.now() + Math.random(),
                name: file.name,
                type: file.type,
                size: file.size,
                data: e.target.result,
                created: new Date().toLocaleString()
            };
            addFile(fileData);
        };
        reader.readAsDataURL(file);
    }
}

// ===== FILE STORAGE =====
function addFile(fileData) {
    let files = getFiles();
    files.push(fileData);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(files));
    loadFiles();
}

function getFiles() {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
}

function deleteFile(id) {
    if (confirm('Delete this file?')) {
        let files = getFiles();
        files = files.filter(f => f.id !== id);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(files));
        loadFiles();
    }
}

// ===== FILE DISPLAY =====
function loadFiles() {
    const files = getFiles();
    fileList.innerHTML = '';

    if (files.length === 0) {
        fileList.innerHTML = '<div class="empty-state"><p>No files yet. Upload something!</p></div>';
        return;
    }

    files.forEach(file => {
        const fileItem = createFileElement(file);
        fileList.appendChild(fileItem);
    });
}

function createFileElement(file) {
    const item = document.createElement('div');
    item.className = 'file-item';

    const icon = getFileIcon(file.name);
    const size = formatFileSize(file.size);

    item.innerHTML = `
        <div class="file-icon">${icon}</div>
        <div class="file-name">${file.name}</div>
        <div class="file-size">${size}</div>
        <div class="file-actions">
            <button class="view-btn" onclick="viewFile(${file.id})">View</button>
            <button class="delete-btn" onclick="deleteFile(${file.id})">Delete</button>
        </div>
    `;

    return item;
}

function getFileIcon(filename) {
    const ext = filename.split('.').pop().toLowerCase();
    const icons = {
        'swf': '🎮',
        'html': '🌐',
        'js': '⚙️',
        'css': '🎨',
        'txt': '📄',
        'pdf': '📕',
        'png': '🖼️',
        'jpg': '🖼️',
        'jpeg': '🖼️',
        'gif': '🖼️',
        'zip': '📦',
        'rar': '📦',
        'json': '📋'
    };
    return icons[ext] || '📁';
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

// ===== FILE VIEWER =====
function viewFile(id) {
    const files = getFiles();
    const file = files.find(f => f.id === id);
    if (!file) return;

    viewerContent.innerHTML = '';
    const ext = file.name.split('.').pop().toLowerCase();

    if (['png', 'jpg', 'jpeg', 'gif'].includes(ext)) {
        const img = document.createElement('img');
        img.src = file.data;
        viewerContent.appendChild(img);
    } else if (ext === 'txt') {
        const pre = document.createElement('pre');
        fetch(file.data)
            .then(r => r.blob())
            .then(blob => blob.text())
            .then(text => pre.textContent = text)
            .catch(() => pre.textContent = 'Could not load text file');
        viewerContent.appendChild(pre);
    } else if (ext === 'html') {
        const iframe = document.createElement('iframe');
        iframe.srcDoc = getHtmlFromDataUrl(file.data);
        viewerContent.appendChild(iframe);
    } else if (ext === 'swf') {
        const ruffle = document.createElement('div');
        const swf = document.createElement('swf');
        swf.data = file.data;
        ruffle.appendChild(swf);
        viewerContent.appendChild(ruffle);
        window.RufflePlayer?.newest()?.createPlayer()?.load({ data: file.data });
    } else {
        viewerContent.innerHTML = `<p>Preview not available for ${ext} files. <a href="${file.data}" download="${file.name}">Download instead</a></p>`;
    }

    viewer.style.display = 'flex';
}

function getHtmlFromDataUrl(dataUrl) {
    const base64 = dataUrl.split(',')[1];
    const html = atob(base64);
    return html;
}

function closeViewer() {
    viewer.style.display = 'none';
    viewerContent.innerHTML = '';
}

// Close viewer on background click
viewer.addEventListener('click', (e) => {
    if (e.target === viewer) closeViewer();
});
