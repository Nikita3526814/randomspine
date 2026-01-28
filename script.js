// DOM Elements
const itemsInput = document.getElementById('itemsInput');
const createBtn = document.getElementById('createBtn');
const inputSection = document.getElementById('inputSection');
const wheelSection = document.getElementById('wheelSection');
const canvas = document.getElementById('wheelCanvas');
const ctx = canvas.getContext('2d');
const spinBtn = document.getElementById('spinBtn');
const editBtn = document.getElementById('editBtn');
const resultModal = document.getElementById('resultModal');
const winnerDisplay = document.getElementById('winnerDisplay');
const closeModalBtn = document.getElementById('closeModalBtn');
const countDisplay = document.getElementById('countDisplay');

// State
let items = [];
let colors = [];
let currentRotation = 0;
let isSpinning = false;
const MAX_ITEMS = 200; // Performance Limit

// Palette
const colorPalette = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4',
    '#FFEEAD', '#D4A5A5', '#9B59B6', '#3498DB',
    '#E67E22', '#2ECC71', '#F1C40F', '#E74C3C'
];

// Initialize Telegram WebApp
if (window.Telegram && window.Telegram.WebApp) {
    window.Telegram.WebApp.ready();
    window.Telegram.WebApp.expand();
}

// Live Counter
itemsInput.addEventListener('input', () => {
    const text = itemsInput.value.trim();
    const count = text ? text.split('\n').filter(i => i.trim()).length : 0;
    countDisplay.textContent = `${count} items ${count > MAX_ITEMS ? '(MAX ' + MAX_ITEMS + ')' : ''}`;
    countDisplay.style.color = count > MAX_ITEMS ? '#ff4444' : '#a0a0b0';
});

// Event Listeners
createBtn.addEventListener('click', () => {
    const text = itemsInput.value.trim();
    if (!text) {
        if (window.Telegram && window.Telegram.WebApp) {
            window.Telegram.WebApp.HapticFeedback.notificationOccurred('error');
        }
        alert('Please enter some items first!');
        return;
    }

    let rawItems = text.split('\n').filter(item => item.trim() !== '').map(item => item.trim());

    if (rawItems.length < 2) {
        alert('Please enter at least 2 items.');
        return;
    }

    // Optimization: Hard limit on items to prevent rendering crash
    if (rawItems.length > MAX_ITEMS) {
        alert(`Too many items! Optimized to first ${MAX_ITEMS}.`);
        items = rawItems.slice(0, MAX_ITEMS);
    } else {
        items = rawItems;
    }

    // Assign colors cyclically
    colors = items.map((_, i) => colorPalette[i % colorPalette.length]);

    inputSection.classList.add('hidden');
    wheelSection.classList.remove('hidden');

    drawWheel();
});

editBtn.addEventListener('click', () => {
    wheelSection.classList.add('hidden');
    inputSection.classList.remove('hidden');
});

spinBtn.addEventListener('click', spinWheel);
closeModalBtn.addEventListener('click', () => {
    resultModal.classList.add('hidden');
});

// Wheel Logic
function drawWheel() {
    if (items.length === 0) return;

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = canvas.width / 2 - 10;
    const sliceAngle = (2 * Math.PI) / items.length;

    // Clear
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(currentRotation);

    // Optimized Rendering: 
    // If items > 50, don't draw text on slices to prevent clutter/perf issues, only colors
    const showText = items.length <= 50;

    items.forEach((item, i) => {
        const startAngle = i * sliceAngle;
        const endAngle = (i + 1) * sliceAngle;

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, radius, startAngle, endAngle);
        ctx.closePath();
        ctx.fillStyle = colors[i];
        ctx.fill();
        ctx.lineWidth = items.length > 50 ? 0.5 : 2; // thinner lines for many items
        ctx.strokeStyle = "rgba(0,0,0,0.2)";
        ctx.stroke();

        if (showText) {
            ctx.save();
            ctx.rotate(startAngle + sliceAngle / 2);
            ctx.textAlign = "right";
            ctx.fillStyle = "#fff";
            ctx.font = "bold 16px Outfit, sans-serif";
            ctx.shadowColor = "rgba(0,0,0,0.5)";
            ctx.shadowBlur = 4;
            ctx.fillText(item.length > 15 ? item.substring(0, 15) + '..' : item, radius - 20, 5);
            ctx.restore();
        }
    });

    // Hub
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, 2 * Math.PI);
    ctx.fillStyle = "#1a1a2e";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#fff";
    ctx.stroke();

    ctx.restore();
}

function spinWheel() {
    if (isSpinning) return;
    isSpinning = true;
    spinBtn.disabled = true;

    if (window.Telegram && window.Telegram.WebApp) {
        window.Telegram.WebApp.HapticFeedback.impactOccurred('medium');
    }

    const minSpins = 5;
    const maxSpins = 10;
    const totalSpins = Math.random() * (maxSpins - minSpins) + minSpins;
    const randomOffset = Math.random() * (2 * Math.PI);
    const targetRotation = currentRotation + (totalSpins * 2 * Math.PI) + randomOffset;

    const duration = 4000;
    const startTime = performance.now();
    const startRotation = currentRotation;

    function animate(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);

        // Easing: Cubic Out
        const ease = 1 - Math.pow(1 - progress, 3);

        currentRotation = startRotation + (targetRotation - startRotation) * ease;

        drawWheel();

        if (progress < 1) {
            requestAnimationFrame(animate);
        } else {
            finishSpin();
        }
    }

    requestAnimationFrame(animate);
}

function finishSpin() {
    isSpinning = false;
    spinBtn.disabled = false;

    const normalizedRotation = currentRotation % (2 * Math.PI);
    let pointerTheta = (3 * Math.PI / 2) - normalizedRotation;
    if (pointerTheta < 0) pointerTheta += (2 * Math.PI);

    const sliceAngle = (2 * Math.PI) / items.length;
    const winnerIndex = Math.floor(pointerTheta / sliceAngle);
    const safeIndex = winnerIndex % items.length;

    const winner = items[safeIndex];
    showResult(winner);
}

function showResult(text) {
    winnerDisplay.textContent = text;
    resultModal.classList.remove('hidden');

    if (window.Telegram && window.Telegram.WebApp) {
        window.Telegram.WebApp.HapticFeedback.notificationOccurred('success');
    }

    confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: colors
    });
}
