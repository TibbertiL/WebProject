// ============== Слайдер ==============
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const dotsContainer = document.getElementById('sliderDots');

if (prevBtn && nextBtn && dotsContainer) {
  const slides = document.querySelectorAll('.slides img');
  let currentIndex = 0;

  slides.forEach((_, i) => {
    const dot = document.createElement('div');
    dot.classList.add('dot');
    if (i === 0) dot.classList.add('active');
    dot.addEventListener('click', () => goToSlide(i));
    dotsContainer.appendChild(dot);
  });

  function updateSlider() {
    document.querySelector('.slides').style.transform = `translateX(-${currentIndex * 100}%)`;
    document.querySelectorAll('.dot').forEach((dot, i) => {
      dot.classList.toggle('active', i === currentIndex);
    });
  }

  function goToSlide(index) {
    currentIndex = index;
    updateSlider();
  }

  function nextSlide() {
    currentIndex = (currentIndex + 1) % slides.length;
    updateSlider();
  }

  function prevSlide() {
    currentIndex = (currentIndex - 1 + slides.length) % slides.length;
    updateSlider();
  }

  let slideInterval = setInterval(nextSlide, 6000);

  [prevBtn, nextBtn, ...document.querySelectorAll('.dot')].forEach(el => {
    el.addEventListener('click', () => {
      clearInterval(slideInterval);
      slideInterval = setInterval(nextSlide, 6000);
    });
  });

  prevBtn.addEventListener('click', prevSlide);
  nextBtn.addEventListener('click', nextSlide);
}

// ============== API-запросы ==============
const loadingSection = document.getElementById('loading');
const errorSection = document.getElementById('error');
const astronautsSection = document.getElementById('astronauts');
const earthSection = document.getElementById('earth');
const crewList = document.getElementById('crew-list');
const earthImage = document.getElementById('earth-image');
const earthDate = document.getElementById('earth-date');

if (loadingSection) {
  async function fetchAstronauts() {
    try {
      const response = await fetch('https://api.open-notify.org/astros.json');
      if (!response.ok) throw new Error();
      const data = await response.json();
      crewList.innerHTML = '';
      data.people.forEach(person => {
        const li = document.createElement('li');
        li.textContent = `${person.name} — ${person.craft}`;
        crewList.appendChild(li);
      });
      return true;
    } catch (err) {
      return false;
    }
  }

  async function fetchEarthImage() {
    try {
      // 🔥 Исправлен URL: убраны пробелы!
      const listRes = await fetch('https://epic.gsfc.nasa.gov/api/natural');
      if (!listRes.ok) throw new Error();
      const images = await listRes.json();
      if (images.length === 0) throw new Error();

      const latest = images[0];
      const date = latest.date.split(' ')[0];
      const ymd = date.replace(/-/g, '/');
      const imageName = latest.image;
      // 🔥 Исправлен URL: нет лишних пробелов!
      earthImage.src = `https://epic.gsfc.nasa.gov/archive/natural/${ymd}/png/${imageName}.png`;
      earthDate.textContent = `Снято: ${date}`;
      return true;
    } catch (err) {
      console.error('Ошибка загрузки EPIC:', err);
      return false;
    }
  }

  async function init() {
    const astronautsOk = await fetchAstronauts();
    const earthOk = await fetchEarthImage();

    loadingSection.classList.add('hidden');

    if (astronautsOk && astronautsSection) astronautsSection.classList.remove('hidden');
    if (earthOk && earthSection) earthSection.classList.remove('hidden');

    if (!astronautsOk && !earthOk && errorSection) {
      errorSection.classList.remove('hidden');
    }
  }

  init();
}

// ============== Мини-игра: Защитник орбиты ==============
const canvas = document.getElementById('spaceGame');
const scoreDisplay = document.getElementById('gameScore');
const startBtn = document.getElementById('startGameBtn');

if (canvas && scoreDisplay && startBtn) {
  let gameActive = false;
  let gameScore = 0;
  let objects = [];
  let animationId = null;
  const ctx = canvas.getContext('2d');

  // 🌌 Звёзды генерируются один раз — нет мерцания
  const stars = [];
  for (let i = 0; i < 120; i++) {
    stars.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      radius: Math.random() * 1.3
    });
  }

  function drawStars() {
    ctx.fillStyle = '#fff';
    stars.forEach(star => {
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  class SpaceObject {
    constructor() {
      this.type = Math.random() > 0.5 ? 'satellite' : 'rocket';
      this.x = Math.random() * (canvas.width - 50);
      this.y = -60;
      this.size = 40;
      this.hitRadius = 30; // можно кликать рядом
      this.speed = 0.8 + Math.random() * 1.8;
    }

    update() {
      this.y += this.speed;
    }

    draw() {
      const emoji = this.type === 'satellite' ? '🛰️' : '🚀';
      ctx.font = '32px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(emoji, this.x + this.size / 2, this.y + this.size / 2);
    }

    isOffScreen() {
      return this.y > canvas.height + 50;
    }

    isClicked(clickX, clickY) {
      const dx = clickX - (this.x + this.size / 2);
      const dy = clickY - (this.y + this.size / 2);
      const distance = Math.sqrt(dx * dx + dy * dy);
      return distance <= this.hitRadius;
    }
  }

  function spawnObject() {
    if (gameActive && Math.random() < 0.025) {
      objects.push(new SpaceObject());
    }
  }

  function updateGame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawStars();

    for (let i = objects.length - 1; i >= 0; i--) {
      objects[i].update();
      objects[i].draw();
      if (objects[i].isOffScreen()) {
        objects.splice(i, 1);
      }
    }

    spawnObject();

    if (gameActive) {
      animationId = requestAnimationFrame(updateGame);
    }
  }

  canvas.addEventListener('click', (e) => {
    if (!gameActive) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    for (let i = objects.length - 1; i >= 0; i--) {
      if (objects[i].isClicked(x, y)) {
        objects.splice(i, 1);
        gameScore += 10;
        scoreDisplay.textContent = `Очки: ${gameScore}`;
        break;
      }
    }
  });

  startBtn.addEventListener('click', () => {
    if (gameActive) return;

    gameActive = true;
    gameScore = 0;
    objects = [];
    scoreDisplay.textContent = `Очки: ${gameScore}`;
    startBtn.textContent = 'Игра запущена!';
    startBtn.disabled = true;

    updateGame();

    setTimeout(() => {
      gameActive = false;
      startBtn.textContent = 'Играть снова';
      startBtn.disabled = false;
      if (animationId) cancelAnimationFrame(animationId);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#4facfe';
      ctx.font = '20px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`Игра окончена! Очков: ${gameScore}`, canvas.width / 2, canvas.height / 2);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
    }, 30000);
  });
}
