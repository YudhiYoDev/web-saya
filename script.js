// 1. KONFIGURASI SUPABASE (Pakai self-hosted Coolify lu yang asli)
const SUPABASE_URL = 'http://supabasekong-rz9k7kx1d763mrulbvdcr7yl.103.193.179.235.sslip.io:8000';
const SUPABASE_ANON_KEY = 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJpc3MiOiJzdXBhYmFzZSIsImlhdCI6MTc4MTUxODMyMCwiZXhwIjo0OTM3MTkxOTIwLCJyb2xlIjoiYW5vbiJ9.7MzLWh3rHPjrTP5h56wQHgGhv5v4GtI5yIM19Qdyw_c';

// Pastikan namanya 'supabase'
const supabase = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function testConnection() {
    try {
        const { data, error } = await supabase.from('bx_curhat_anonim').select('*').limit(1);
        if (error) {
             console.log("❌ Koneksi Error:", error);
        } else {
             console.log("✅ Koneksi Sukses! Database Coolify jalan:", data);
        }
    } catch (err) {
        console.error("❌ Terjadi masalah:", err);
    }
}

testConnection();

const container = document.getElementById('bubble-container');
const btnSend = document.getElementById('btn-send');
const inputCurhat = document.getElementById('curhat-input');

const modal = document.getElementById('modal');
const modalText = document.getElementById('modal-text');
const btnClose = document.getElementById('btn-close');
const btnReacts = document.querySelectorAll('.btn-react');
const activeReactionsDisplay = document.getElementById('active-reactions');

let bubblesData = [];
let currentActiveBubbleId = null; 

// 2. AMBIL DATA DARI SUPABASE
async function fetchCurhatan() {
    container.innerHTML = ''; 
    bubblesData = [];

    // PERBAIKAN: Pakai 'supabase', BUKAN 'supabaseClient'
    const { data, error } = await supabase
        .from('bx_curhat_anonim')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

    if (error) {
        console.error('Gagal narik data:', error.message);
        return;
    }

    if (data) {
        data.forEach(item => {
            renderBubbleToScreen(item.id, item.teks_curhat, item.total_reaksi, item.detail_reaksi?.list || []);
        });
    }
}

function renderBubbleToScreen(id, text, totalReactions, reactionsArray) {
    const el = document.createElement('div');
    el.className = 'bubble';
    
    if (totalReactions >= 1000) el.classList.add('diamond');
    else if (totalReactions >= 100) el.classList.add('gold');
    else if (totalReactions >= 50) el.classList.add('silver');

    el.innerText = text;

    const reactionBadge = document.createElement('div');
    reactionBadge.className = 'bubble-reactions';
    if (totalReactions > 0) {
        reactionBadge.style.display = 'block';
        reactionBadge.innerText = `🔥 ${totalReactions}`;
    }
    el.appendChild(reactionBadge);
    container.appendChild(el);

    const widthBounds = container.clientWidth || window.innerWidth;
    const heightBounds = container.clientHeight || (window.innerHeight - 80);

    const bubbleObj = {
        id: id,
        element: el,
        badge: reactionBadge,
        text: text,
        x: Math.abs(Math.random() * (widthBounds - 120)),
        y: Math.abs(Math.random() * (heightBounds - 120)),
        dx: (Math.random() - 0.5) * 1.5,
        dy: (Math.random() - 0.5) * 1.5,
        width: 110,
        height: 110,
        isDragging: false,
        reactions: reactionsArray
    };

    el.style.transform = `translate(${bubbleObj.x}px, ${bubbleObj.y}px)`;
    bubblesData.push(bubbleObj);
    attachDragAndHoldEvents(bubbleObj);
}

function attachDragAndHoldEvents(b) {
    let startX, startY;
    let initialBubbleX, initialBubbleY;
    let isMoved = false;

    b.element.addEventListener('pointerdown', (e) => {
        b.isDragging = true;
        isMoved = false;
        startX = e.clientX;
        startY = e.clientY;
        initialBubbleX = b.x;
        initialBubbleY = b.y;
        b.element.setPointerCapture(e.pointerId);
    });

    b.element.addEventListener('pointermove', (e) => {
        if (!b.isDragging) return;
        let deltaX = e.clientX - startX;
        let deltaY = e.clientY - startY;

        if (Math.abs(deltaX) > 5 || Math.abs(deltaY) > 5) {
            isMoved = true;
        }

        if (isMoved) {
            let newX = initialBubbleX + deltaX;
            let newY = initialBubbleY + deltaY;

            newX = Math.max(0, Math.min(newX, container.clientWidth - b.width));
            newY = Math.max(0, Math.min(newY, container.clientHeight - b.height));

            b.x = newX;
            b.y = newY;
            b.element.style.transform = `translate(${b.x}px, ${b.y}px)`;
        }
    });

    const endDrag = () => {
        if (!b.isDragging) return;
        b.isDragging = false;
        
        if (!isMoved) {
            openModal(b);
        }
    };

    b.element.addEventListener('pointerup', endDrag);
    b.element.addEventListener('pointercancel', endDrag);
}

function animate() {
    const playWidth = container.clientWidth || window.innerWidth;
    const playHeight = container.clientHeight || (window.innerHeight - 80);

    bubblesData.forEach(b => {
        if (!b.isDragging) {
            b.x += b.dx;
            b.y += b.dy;

            if (b.x <= 0) { b.x = 0; b.dx *= -1; }
            if (b.x + b.width >= playWidth) { b.x = playWidth - b.width; b.dx *= -1; }
            
            if (b.y <= 0) { b.y = 0; b.dy *= -1; }
            if (b.y + b.height >= playHeight) { b.y = playHeight - b.height; b.dy *= -1; }

            b.element.style.transform = `translate(${b.x}px, ${b.y}px)`;
        }
    });
    requestAnimationFrame(animate);
}

function openModal(b) {
    currentActiveBubbleId = b.id;
    modalText.innerText = b.text;
    updateModalReactions(b);
    modal.classList.remove('hidden');
    playScatterAnimation(b.reactions); 
}

btnClose.addEventListener('click', () => {
    modal.classList.add('hidden');
    currentActiveBubbleId = null;
});

// 4. LOGIKA KIRIM REAKSI
btnReacts.forEach(btn => {
    btn.addEventListener('click', async (e) => {
        if (!currentActiveBubbleId) return;
        
        const emoji = e.target.getAttribute('data-emoji');
        const activeBubble = bubblesData.find(b => b.id === currentActiveBubbleId);
        
        activeBubble.reactions.push(emoji);
        const totalReactions = activeBubble.reactions.length;
        
        updateModalReactions(activeBubble);
        activeBubble.badge.style.display = 'block';
        activeBubble.badge.innerText = `🔥 ${totalReactions}`;

        activeBubble.element.classList.remove('silver', 'gold', 'diamond');
        if (totalReactions >= 1000) activeBubble.element.classList.add('diamond');
        else if (totalReactions >= 100) activeBubble.element.classList.add('gold');
        else if (totalReactions >= 50) activeBubble.element.classList.add('silver');

        const rect = e.target.getBoundingClientRect();
        const startX = rect.left + (rect.width / 2);
        const startY = rect.top;
        let burstCount = totalReactions >= 1000 ? 20 : (totalReactions >= 100 ? 10 : (totalReactions >= 50 ? 5 : 1));

        for (let i = 0; i < burstCount; i++) {
            setTimeout(() => {
                const flyingEl = document.createElement('div');
                flyingEl.className = 'flying-emoji';
                flyingEl.innerText = emoji;
                flyingEl.style.left = (startX + (Math.random() - 0.5) * 80) + 'px';
                flyingEl.style.top = startY + 'px';
                document.body.appendChild(flyingEl);
                setTimeout(() => flyingEl.remove(), 1500);
            }, i * 80);
        }

        // PERBAIKAN: Pakai 'supabase', BUKAN 'supabaseClient'
        await supabase
            .from('bx_curhat_anonim')
            .update({ 
                total_reaksi: totalReactions,
                detail_reaksi: { list: activeBubble.reactions }
            })
            .eq('id', activeBubble.id);
    });
});

function updateModalReactions(b) {
    if (!b.reactions || b.reactions.length === 0) {
        activeReactionsDisplay.innerText = "Belum ada reaksi.";
        return;
    }

    let counts = {};
    b.reactions.forEach(emoji => {
        counts[emoji] = (counts[emoji] || 0) + 1;
    });

    let summaryHtml = '<div style="display: flex; gap: 15px; justify-content: center; font-size: 1.2rem; font-weight: bold; flex-wrap: wrap;">';
    for (let [emoji, count] of Object.entries(counts)) {
        summaryHtml += `<span>${emoji} ${count}</span>`;
    }
    summaryHtml += '</div>';

    activeReactionsDisplay.innerHTML = summaryHtml;
}

// 5. LOGIKA KIRIM DATA BARU KE SUPABASE
btnSend.addEventListener('click', async () => {
    const text = inputCurhat.value.trim();
    if (text) {
        // PERBAIKAN: Pakai 'supabase', BUKAN 'supabaseClient'
        const { data, error } = await supabase
            .from('bx_curhat_anonim')
            .insert([{ teks_curhat: text }])
            .select();

        if (error) {
            console.error('Gagal ngirim:', error.message);
            return;
        }

        if (data && data.length > 0) {
            renderBubbleToScreen(data[0].id, data[0].teks_curhat, 0, []);
        }
        
        inputCurhat.value = '';
    }
});

animate();
fetchCurhatan();

function playScatterAnimation(reactions) {
    if (!reactions || reactions.length === 0) return;

    const maxEmojisToAnimate = Math.min(reactions.length, 40);

    for (let i = 0; i < maxEmojisToAnimate; i++) {
        let emoji = reactions[i];
        let el = document.createElement('div');
        el.className = 'emoji-burst';
        el.innerText = emoji;

        let randomX = (Math.random() - 0.5) * 400 + 'px';
        let randomY = (Math.random() - 0.5) * 400 + 'px';
        let randomRot = (Math.random() - 0.5) * 90 + 'deg';

        el.style.setProperty('--x', randomX);
        el.style.setProperty('--y', randomY);
        el.style.setProperty('--rot', randomRot);

        document.body.appendChild(el);

        setTimeout(() => {
            el.remove();
        }, 1200);
    }
}
