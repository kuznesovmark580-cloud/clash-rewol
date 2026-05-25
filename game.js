(function() {
    // ----- CANVAS -----
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');

    // ----- Игровые параметры (ВЕРТИКАЛЬНАЯ АРЕНА) -----
    const ARENA_WIDTH = 900;
    const ARENA_HEIGHT = 700;
    const MID_LINE_Y = ARENA_HEIGHT / 2; // Горизонтальная разделительная линия
    const PLAYER_BASE_Y = ARENA_HEIGHT - 80; // Башня игрока внизу
    const AI_BASE_Y = 80; // Башня ИИ вверху
    
    // ----- Класс юнита -----
    class Unit {
        constructor(id, type, team, x, y) {
            this.id = id;
            this.type = type;
            this.team = team; // 'player' или 'ai'
            this.x = x;
            this.y = y;
            this.hp = this.getMaxHp();
            this.maxHp = this.getMaxHp();
            this.attackDamage = this.getDamage();
            this.attackRange = this.getRange();
            this.attackCooldown = 0;
            this.speed = this.getSpeed();
            this.size = 28;
            this.target = null;
            this.isAttacking = false;
        }
        
        getMaxHp() {
            const stats = { knight: 650, archer: 300, giant: 1500, babyDragon: 850 };
            return stats[this.type];
        }
        
        getDamage() {
            const stats = { knight: 120, archer: 90, giant: 180, babyDragon: 140 };
            return stats[this.type];
        }
        
        getSpeed() {
            const stats = { knight: 2.0, archer: 2.3, giant: 1.3, babyDragon: 2.1 };
            return stats[this.type];
        }
        
        getRange() {
            const stats = { knight: 45, archer: 130, giant: 50, babyDragon: 85 };
            return stats[this.type];
        }
        
        update(unitsList, towers) {
            if (this.hp <= 0) return;
            
            if (this.attackCooldown > 0) this.attackCooldown--;
            
            // Ищем ближайшего врага (юниты или башни)
            let closest = null;
            let minDist = Infinity;
            
            // Проверяем вражеские юниты
            for (let other of unitsList) {
                if (other.team !== this.team && other.hp > 0) {
                    const dx = other.x - this.x;
                    const dy = other.y - this.y;
                    const dist = Math.hypot(dx, dy);
                    if (dist < minDist) {
                        minDist = dist;
                        closest = other;
                    }
                }
            }
            
            // Проверяем вражеские башни
            for (let tower of towers) {
                if (tower.team !== this.team && tower.hp > 0) {
                    const dx = tower.x - this.x;
                    const dy = tower.y - this.y;
                    const dist = Math.hypot(dx, dy);
                    if (dist < minDist) {
                        minDist = dist;
                        closest = tower;
                    }
                }
            }
            
            this.target = closest;
            
            if (this.target && this.target.hp > 0) {
                const dx = this.target.x - this.x;
                const dy = this.target.y - this.y;
                const distance = Math.hypot(dx, dy);
                
                if (distance <= this.attackRange) {
                    if (this.attackCooldown === 0) {
                        this.target.hp -= this.attackDamage;
                        this.attackCooldown = 35;
                        this.isAttacking = true;
                        setTimeout(() => { this.isAttacking = false; }, 150);
                    }
                } else {
                    // Движение к цели
                    const angle = Math.atan2(dy, dx);
                    let moveX = Math.cos(angle) * this.speed;
                    let moveY = Math.sin(angle) * this.speed;
                    let newX = this.x + moveX;
                    let newY = this.y + moveY;
                    newX = Math.min(Math.max(newX, 40), ARENA_WIDTH - 40);
                    newY = Math.min(Math.max(newY, 50), ARENA_HEIGHT - 50);
                    this.x = newX;
                    this.y = newY;
                }
            } else {
                // Движение к вражеской базе
                const targetY = (this.team === 'player') ? AI_BASE_Y : PLAYER_BASE_Y;
                const dy = targetY - this.y;
                if (Math.abs(dy) > 5) {
                    let moveY = (dy > 0 ? this.speed : -this.speed);
                    let newY = this.y + moveY;
                    newY = Math.min(Math.max(newY, 50), ARENA_HEIGHT - 50);
                    this.y = newY;
                }
            }
        }
        
        draw(ctx) {
            let color, icon;
            switch(this.type) {
                case 'knight': color = '#6c7a89'; icon = '⚔️'; break;
                case 'archer': color = '#9baf78'; icon = '🏹'; break;
                case 'giant': color = '#b87333'; icon = '💪'; break;
                case 'babyDragon': color = '#b5651e'; icon = '🐉'; break;
                default: color = '#aaa'; icon = '?';
            }
            
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size - 4, 0, Math.PI * 2);
            ctx.fillStyle = color;
            ctx.fill();
            ctx.strokeStyle = '#333';
            ctx.lineWidth = 2;
            ctx.stroke();
            
            ctx.font = `${this.size + 6}px "Segoe UI", "Apple Color Emoji"`;
            ctx.fillStyle = 'white';
            ctx.shadowBlur = 3;
            ctx.fillText(icon, this.x - 15, this.y + 12);
            ctx.shadowBlur = 0;
            
            // Полоска здоровья
            const hpPercent = this.hp / this.maxHp;
            const barWidth = 44;
            const barX = this.x - barWidth / 2;
            const barY = this.y - this.size - 4;
            ctx.fillStyle = '#7a2e2e';
            ctx.fillRect(barX, barY, barWidth, 7);
            ctx.fillStyle = '#3eff6e';
            ctx.fillRect(barX, barY, barWidth * hpPercent, 7);
            
            if (this.isAttacking) {
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.size + 5, 0, Math.PI * 2);
                ctx.strokeStyle = '#ffaa44';
                ctx.lineWidth = 3;
                ctx.stroke();
            }
            
            ctx.fillStyle = this.team === 'player' ? '#6bd5ff' : '#ff7b6b';
            ctx.font = "bold 16px monospace";
            ctx.fillText(this.team === 'player' ? 'P' : 'E', this.x - 8, this.y - 12);
        }
    }

    // ----- Класс башни (ВЕРТИКАЛЬНЫЕ) -----
    class Tower {
        constructor(team, x, y) {
            this.team = team;
            this.x = x;
            this.y = y;
            this.hp = 2030; // Точно 2030 HP как просили
            this.maxHp = 2030;
            this.attackCooldown = 0;
            this.range = 240;
            this.damage = 100;
        }
        
        update(units) {
            if (this.hp <= 0) return;
            if (this.attackCooldown > 0) this.attackCooldown--;
            
            let target = null;
            for (let u of units) {
                if (u.team !== this.team && u.hp > 0) {
                    const dx = u.x - this.x;
                    const dy = u.y - this.y;
                    const dist = Math.hypot(dx, dy);
                    if (dist <= this.range) {
                        target = u;
                        break;
                    }
                }
            }
            
            if (target && this.attackCooldown === 0) {
                target.hp -= this.damage;
                this.attackCooldown = 30;
            }
        }
        
        draw(ctx) {
            ctx.shadowBlur = 2;
            // Основание башни
            ctx.fillStyle = this.team === 'player' ? '#3a6ea5' : '#b04532';
            ctx.beginPath();
            ctx.rect(this.x - 30, this.y - 35, 60, 70);
            ctx.fill();
            
            // Верхушка
            ctx.fillStyle = '#c9ae74';
            ctx.beginPath();
            ctx.rect(this.x - 15, this.y - 55, 30, 30);
            ctx.fill();
            
            // Крыша
            ctx.fillStyle = '#e6c38a';
            ctx.beginPath();
            ctx.moveTo(this.x - 20, this.y - 55);
            ctx.lineTo(this.x, this.y - 75);
            ctx.lineTo(this.x + 20, this.y - 55);
            ctx.fill();
            
            ctx.fillStyle = '#f2c94c';
            ctx.font = "bold 24px monospace";
            ctx.fillText("🏰", this.x - 16, this.y - 25);
            
            // Полоска здоровья
            const hpPercent = this.hp / this.maxHp;
            ctx.fillStyle = '#4a1e1e';
            ctx.fillRect(this.x - 35, this.y - 85, 70, 10);
            ctx.fillStyle = '#62d962';
            ctx.fillRect(this.x - 35, this.y - 85, 70 * hpPercent, 10);
            
            ctx.fillStyle = 'white';
            ctx.font = "bold 12px monospace";
            ctx.fillText(`${Math.floor(this.hp)}/${this.maxHp}`, this.x - 28, this.y - 88);
            ctx.shadowBlur = 0;
            
            // Коронка команды
            ctx.font = "bold 20px monospace";
            ctx.fillStyle = this.team === 'player' ? '#6bd5ff' : '#ff7b6b';
            ctx.fillText(this.team === 'player' ? '👑' : '👾', this.x - 12, this.y - 98);
        }
    }

    // ----- Глобальное состояние -----
    let units = [];
    let nextId = 100;
    let playerTower, aiTower;
    let playerScore = 0;
    let aiScore = 0;
    let elixir = 5.0;
    let maxElixir = 10;
    let elixirRegenTimer = 0;
    let gameOver = false;
    let winner = null;
    let selectedUnitType = null;
    let aiSpawnCooldown = 0;

    const costMap = { knight: 3, archer: 3, giant: 5, babyDragon: 4 };

    function spawnUnit(unitType, team, clickX, clickY) {
        if (gameOver) return false;
        const cost = costMap[unitType];
        
        if (team === 'player') {
            if (elixir < cost) return false;
            // Спавн только на нижней половине арены (y > MID_LINE_Y)
            let spawnY = clickY;
            if (spawnY < MID_LINE_Y + 30) spawnY = MID_LINE_Y + 50;
            spawnY = Math.min(Math.max(spawnY, MID_LINE_Y + 30), ARENA_HEIGHT - 60);
            
            const newUnit = new Unit(nextId++, unitType, 'player', clickX, spawnY);
            units.push(newUnit);
            elixir -= cost;
            console.log(`Спавн ${unitType}, эликсир: ${elixir.toFixed(1)}`);
            return true;
        }
        return false;
    }

    function updateAI() {
        if (gameOver) return;
        if (aiSpawnCooldown > 0) {
            aiSpawnCooldown--;
            return;
        }
        
        // ИИ спавнит юнитов с задержкой
        if (Math.random() < 0.02 && !gameOver) {
            const types = ['knight', 'archer', 'giant', 'babyDragon'];
            const weights = [3, 3, 2, 2];
            let r = Math.random() * weights.reduce((a, b) => a + b, 0);
            let idx = 0;
            let accum = 0;
            for (let i = 0; i < weights.length; i++) {
                accum += weights[i];
                if (r <= accum) { idx = i; break; }
            }
            const aiType = types[idx];
            let spawnX = 80 + Math.random() * (ARENA_WIDTH - 160);
            let spawnY = Math.min(Math.max(50 + Math.random() * 100, 30), MID_LINE_Y - 40);
            const newUnit = new Unit(nextId++, aiType, 'ai', spawnX, spawnY);
            units.push(newUnit);
            aiSpawnCooldown = 50;
        }
    }

    function updateGame() {
        if (gameOver) return;
        
        // Обновляем юнитов
        for (let i = 0; i < units.length; i++) {
            if (units[i].hp <= 0) {
                units.splice(i, 1);
                i--;
                continue;
            }
            units[i].update(units, [playerTower, aiTower]);
        }
        
        // Обновляем башни
        playerTower.update(units);
        aiTower.update(units);
        
        // Проверяем победу
        if (playerTower.hp <= 0 && !gameOver) {
            gameOver = true;
            winner = 'ai';
            aiScore++;
            document.getElementById('aiScore').innerText = aiScore;
            console.log("AI победил! Башня игрока разрушена");
        }
        if (aiTower.hp <= 0 && !gameOver) {
            gameOver = true;
            winner = 'player';
            playerScore++;
            document.getElementById('playerScore').innerText = playerScore;
            console.log("Игрок победил! Башня AI разрушена");
        }
        
        // Удаляем мертвых юнитов
        units = units.filter(u => u.hp > 0);
        
        // Регенерация эликсира (НЕ БЕСКОНЕЧНЫЙ - есть лимит 10)
        if (!gameOver) {
            if (elixirRegenTimer <= 0) {
                if (elixir < maxElixir) {
                    elixir = Math.min(maxElixir, elixir + 0.35);
                }
                elixirRegenTimer = 12;
            } else {
                elixirRegenTimer--;
            }
        }
    }

    function draw() {
        ctx.clearRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
        
        // Небо и фон
        const gradient = ctx.createLinearGradient(0, 0, 0, ARENA_HEIGHT);
        gradient.addColorStop(0, '#87CEEB');
        gradient.addColorStop(0.5, '#98D8E8');
        gradient.addColorStop(1, '#B0E0E6');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
        
        // Земля
        ctx.fillStyle = '#6B8E23';
        ctx.fillRect(0, ARENA_HEIGHT - 120, ARENA_WIDTH, 120);
        
        // Трава
        ctx.fillStyle = '#7CB518';
        for (let i = 0; i < 15; i++) {
            ctx.beginPath();
            ctx.moveTo(i * 70, ARENA_HEIGHT - 115);
            ctx.lineTo(i * 70 + 35, ARENA_HEIGHT - 135);
            ctx.lineTo(i * 70 - 35, ARENA_HEIGHT - 135);
            ctx.fill();
        }
        
        // Верхняя земля (для ИИ)
        ctx.fillStyle = '#8B5A2B';
        ctx.fillRect(0, 0, ARENA_WIDTH, 60);
        ctx.fillStyle = '#A87542';
        for (let i = 0; i < 15; i++) {
            ctx.beginPath();
            ctx.moveTo(i * 70, 55);
            ctx.lineTo(i * 70 + 35, 35);
            ctx.lineTo(i * 70 - 35, 35);
            ctx.fill();
        }
        
        // Разделительная линия (горизонтальная)
        ctx.beginPath();
        ctx.setLineDash([15, 25]);
        ctx.strokeStyle = '#FFD700';
        ctx.lineWidth = 4;
        ctx.moveTo(20, MID_LINE_Y);
        ctx.lineTo(ARENA_WIDTH - 20, MID_LINE_Y);
        ctx.stroke();
        ctx.setLineDash([]);
        
        // Рисуем башни
        playerTower.draw(ctx);
        aiTower.draw(ctx);
        
        // Рисуем юнитов
        for (let u of units) u.draw(ctx);
        
        // Отображение эликсира
        ctx.font = "bold 26px monospace";
        ctx.fillStyle = "#FFE484";
        ctx.shadowBlur = 3;
        ctx.fillText(`💎 ${elixir.toFixed(1)}/${maxElixir}`, 25, 65);
        
        // Game over экран
        if (gameOver) {
            ctx.fillStyle = 'rgba(0,0,0,0.85)';
            ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
            ctx.font = "bold 42px monospace";
            ctx.fillStyle = winner === 'player' ? '#FFD966' : '#FF8866';
            ctx.shadowBlur = 6;
            let msg = winner === 'player' ? 'ПОБЕДА!' : 'ПОРАЖЕНИЕ...';
            ctx.fillText(msg, ARENA_WIDTH / 2 - 100, ARENA_HEIGHT / 2);
            ctx.font = "24px monospace";
            ctx.fillStyle = "white";
            ctx.fillText("Нажми «БИТВА» для реванша", ARENA_WIDTH / 2 - 170, ARENA_HEIGHT / 2 + 70);
        }
        
        // Подсказка
        ctx.font = "bold 14px monospace";
        ctx.fillStyle = "#F5E6B0";
        ctx.shadowBlur = 1;
        ctx.fillText("⚡ Выбери карту → кликни на нижнюю половину арены", 25, ARENA_HEIGHT - 18);
        ctx.shadowBlur = 0;
    }

    function resetGame() {
        gameOver = false;
        winner = null;
        units = [];
        nextId = 100;
        elixir = 5.0;
        playerScore = 0;
        aiScore = 0;
        document.getElementById('playerScore').innerText = "0";
        document.getElementById('aiScore').innerText = "0";
        playerTower = new Tower('player', ARENA_WIDTH / 2, PLAYER_BASE_Y);
        aiTower = new Tower('ai', ARENA_WIDTH / 2, AI_BASE_Y);
        elixirRegenTimer = 0;
        aiSpawnCooldown = 30;
        console.log("Игра сброшена");
    }

    function updateElixirUI() {
        const percent = (elixir / maxElixir) * 100;
        document.getElementById('elixirFill').style.width = `${percent}%`;
        document.getElementById('elixirAmount').innerHTML = `⚡ ${elixir.toFixed(1)}`;
    }

    function setupEventListeners() {
        canvas.addEventListener('click', (e) => {
            if (gameOver) return;
            const rect = canvas.getBoundingClientRect();
            const scaleX = canvas.width / rect.width;
            const scaleY = canvas.height / rect.height;
            let mouseX = (e.clientX - rect.left) * scaleX;
            let mouseY = (e.clientY - rect.top) * scaleY;
            
            if (selectedUnitType && mouseY > MID_LINE_Y) {
                const success = spawnUnit(selectedUnitType, 'player', mouseX, mouseY);
                if (!success && elixir < costMap[selectedUnitType]) {
                    const msgDiv = document.createElement('div');
                    msgDiv.innerText = "❌ Недостаточно эликсира!";
                    msgDiv.style.position = 'fixed';
                    msgDiv.style.bottom = '100px';
                    msgDiv.style.left = '20px';
                    msgDiv.style.background = 'rgba(0,0,0,0.8)';
                    msgDiv.style.color = '#FF6B6B';
                    msgDiv.style.padding = '8px 16px';
                    msgDiv.style.borderRadius = '30px';
                    msgDiv.style.fontWeight = 'bold';
                    msgDiv.style.zIndex = '1000';
                    document.body.appendChild(msgDiv);
                    setTimeout(() => msgDiv.remove(), 800);
                }
            } else if (mouseY <= MID_LINE_Y && selectedUnitType) {
                const msgDiv = document.createElement('div');
                msgDiv.innerText = "⚠️ Ставь юнитов только на свою половину (внизу)!";
                msgDiv.style.position = 'fixed';
                msgDiv.style.bottom = '100px';
                msgDiv.style.left = '20px';
                msgDiv.style.background = 'rgba(0,0,0,0.8)';
                msgDiv.style.color = '#FFD966';
                msgDiv.style.padding = '8px 16px';
                msgDiv.style.borderRadius = '30px';
                document.body.appendChild(msgDiv);
                setTimeout(() => msgDiv.remove(), 800);
            }
        });
        
        const cards = document.querySelectorAll('.unit-card');
        cards.forEach(card => {
            card.addEventListener('click', (e) => {
                e.stopPropagation();
                if (gameOver) return;
                const unit = card.getAttribute('data-unit');
                selectedUnitType = unit;
                cards.forEach(c => {
                    c.style.border = "2px solid #a77b2e";
                    c.style.transform = "";
                });
                card.style.border = "3px solid gold";
                card.style.transform = "scale(1.02)";
                setTimeout(() => {
                    if (selectedUnitType === unit)
                        card.style.transform = "";
                }, 150);
            });
        });
        
        document.getElementById('resetGame').addEventListener('click', () => {
            resetGame();
            selectedUnitType = null;
            cards.forEach(c => {
                c.style.border = "";
                c.style.transform = "";
            });
        });
    }

    function gameLoop() {
        if (!gameOver) {
            updateAI();
            updateGame();
            updateElixirUI();
        }
        draw();
        requestAnimationFrame(gameLoop);
    }
    
    resetGame();
    setupEventListeners();
    gameLoop();
})();