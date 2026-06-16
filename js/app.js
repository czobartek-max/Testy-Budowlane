let questions = [];
let currentQuestion = 0;
let score = 0;
let userAnswers = [];

function startQuiz(category) {
    if (typeof allQuestions === 'undefined') {
        alert("Błąd: Baza pytań nie została załadowana.");
        return;
    }
    questions = allQuestions.filter(q => q.category === category);
    if (questions.length === 0) return alert("Brak pytań w tej kategorii.");
    
    // Ukrywamy menu główne oraz kalkulator
    document.querySelector(".menu").style.display = "none";
    const kalkulator = document.getElementById("kalkulatorSekcja");
    if (kalkulator) kalkulator.style.display = "none"; 

    // Pokazujemy wybór poziomu zaawansowania
    document.getElementById("levelSelection").style.display = "block";
}

function selectLevel(level) {
    questions = questions.filter(q => q.level === level);
    if (questions.length === 0) { 
        alert("Brak pytań o tym poziomie."); 
        location.reload(); 
        return; 
    }
    currentQuestion = 0; score = 0;
    userAnswers = new Array(questions.length).fill(null);
    
    // Ukrywamy wybór poziomu
    document.getElementById("levelSelection").style.display = "none";
    
    // Bezpiecznie upewniamy się, że sekcja mechaniki jest niewidoczna
    const kalkulator = document.getElementById("kalkulatorSekcja");
    if (kalkulator) kalkulator.style.display = "none";

    // Otwieramy sam quiz
    document.getElementById("quizContainer").style.display = "block";
    loadQuestion();
}

function loadQuestion() {
    const q = questions[currentQuestion];
    document.getElementById("counter").innerText = `Pytanie ${currentQuestion + 1}/${questions.length}`;
    document.getElementById("question").innerText = q.question;
    const container = document.getElementById("answers");
    container.innerHTML = "";
    q.answers.forEach((ans, idx) => {
        const btn = document.createElement("button");
        btn.innerText = ans; btn.className = "answer-btn";
        if (userAnswers[currentQuestion] === idx) btn.classList.add("selected");
        btn.onclick = () => selectAnswer(idx);
        container.appendChild(btn);
    });
    if (document.getElementById("prevBtn")) {
        document.getElementById("prevBtn").style.display = currentQuestion === 0 ? "none" : "inline-block";
    }
}

function selectAnswer(index) {
    userAnswers[currentQuestion] = index;
    const buttons = document.querySelectorAll(".answer-btn");
    buttons.forEach((btn, i) => {
        if (i === index) btn.classList.add("selected");
        else btn.classList.remove("selected");
    });
}

function prevQuestion() { if (currentQuestion > 0) { currentQuestion--; loadQuestion(); } }

function nextQuestion() {
    if (userAnswers[currentQuestion] === null) return alert("Zaznacz odpowiedź!");
    if (currentQuestion < questions.length - 1) { 
        currentQuestion++; 
        loadQuestion(); 
    } else {
        score = 0; questions.forEach((q, i) => { if (userAnswers[i] === q.correct) score++; });
        const pct = Math.round((score / questions.length) * 100);
        
        document.getElementById("quizContainer").innerHTML = `
            <div style="text-align: center; padding: 20px;">
                <h2>Koniec testu!</h2>
                <h3>${pct >= 75 ? "<span style='color:#4cd137;'>ZDANY! 🎉</span>" : "<span style='color:#e84118;'>NIEZDANY ❌</span>"}</h3>
                <p>Wynik: <strong style="color:#38bdf8; font-size:24px;">${pct}%</strong></p>
                <button onclick="location.reload()" style="padding:10px 20px; background:#0284c7; color:#fff; border:none; border-radius:4px; cursor:pointer; margin-top:15px;">Powrót</button>
            </div>`;
    }
}

// =========================================================================
// SILNIK MECHANIKI I GENEROWANIA WYKRESÓW ROZDZIELNYCH
// =========================================================================
function switchSchema() {
    const type = document.getElementById("structuralType").value;
    const divH = document.getElementById("divH");
    const lblL = document.getElementById("lblL");

    if (type === "rama") {
        divH.style.display = "block";
        lblL.innerText = "Długość rygla ramy L (m):";
    } else {
        divH.style.display = "none";
        lblL.innerText = "Długość belki L (m):";
    }
}

// Rezerwacja pamięci na wykresy Chart.js
let chartInstanceN = null;
let chartInstanceV = null;
let chartInstanceM = null;

function obliczKonstrukcje() {
    const type = document.getElementById("structuralType").value;
    const L = parseFloat(document.getElementById('beamL').value);
    const P_y = parseFloat(document.getElementById('forcePy').value);
    const xP = parseFloat(document.getElementById('forceX').value);
    const P_x = parseFloat(document.getElementById('forcePx').value);
    
    const frameHInput = document.getElementById('frameH');
    const H = frameHInput ? parseFloat(frameHInput.value) : 3;

    if (isNaN(L) || L <= 0 || xP > L) {
        alert("Błąd: Odległość x siły nie może przekraczać gabarytu L elementu!");
        return;
    }

    let HA = 0, VA = 0, VB = 0, MA = 0;
    let labels = [];
    let dataN = [];
    let dataV = [];
    let dataM = [];
    const krok = 0.2;

    if (type === "belka") {
        // --- BELKA WOLNOPADPARTA ---
        HA = -P_x;
        VB = (P_y * xP) / L;
        VA = P_y - VB;
        MA = 0;

        document.getElementById("containerVB").style.display = "block";
        document.getElementById("containerMA").style.display = "none";

        for (let i = 0; i <= L; i = parseFloat((i + krok).toFixed(2))) {
            labels.push(i.toFixed(1) + "m");
            dataN.push(i < xP ? -HA : 0);
            dataV.push(i < xP ? VA : -VB);
            dataM.push(i <= xP ? VA * i : VB * (L - i));
        }
    } 
    else if (type === "wspornik") {
        // --- WSPORNIK (Utwierdzenie w A) ---
        HA = -P_x;
        VA = P_y;
        VB = 0;
        MA = P_y * xP;

        document.getElementById("containerVB").style.display = "none";
        document.getElementById("containerMA").style.display = "block";

        for (let i = 0; i <= L; i = parseFloat((i + krok).toFixed(2))) {
            labels.push(i.toFixed(1) + "m");
            dataN.push(i < xP ? -HA : 0);
            dataV.push(i < xP ? VA : 0);
            dataM.push(i <= xP ? VA * (xP - i) : 0);
        }
    } 
    else if (type === "rama") {
        // --- RAMA L-KSZTAŁTNA ---
        HA = -P_x;
        VA = P_y;
        VB = 0;
        MA = (P_y * xP) + (P_x * H);

        document.getElementById("containerVB").style.display = "none";
        document.getElementById("containerMA").style.display = "block";

        // Słup pionowy
        for (let j = 0; j <= H; j = parseFloat((j + krok).toFixed(2))) {
            labels.push("Słup " + j.toFixed(1) + "m");
            dataN.push(-VA); 
            dataV.push(-HA); 
            dataM.push(MA - (-HA * j)); 
        }
        // Rygiel poziomy
        for (let i = 0; i <= L; i = parseFloat((i + krok).toFixed(2))) {
            labels.push("Rygiel " + i.toFixed(1) + "m");
            dataN.push(0); 
            dataV.push(i < xP ? VA : 0);
            dataM.push(i <= xP ? VA * (xP - i) : 0);
        }
    }

    // Aktualizacja wskaźników tekstowych
    document.getElementById('resHA').innerText = HA.toFixed(2);
    document.getElementById('resVA').innerText = VA.toFixed(2);
    if (document.getElementById('resVB')) document.getElementById('resVB').innerText = VB.toFixed(2);
    if (document.getElementById('resMA')) document.getElementById('resMA').innerText = MA.toFixed(2);
    
    document.getElementById('mechanikaWyniki').style.display = 'block';
    document.getElementById('chartsContainer').style.display = 'flex';

    // Rysowanie 3 osobnych płócien
    chartInstanceN = budujWykres(document.getElementById('chartN').getContext('2d'), chartInstanceN, labels, dataN, 'Siły Normalne N (kN)', '#f59e0b', 'rgba(245, 158, 11, 0.1)', true, false);
    chartInstanceV = budujWykres(document.getElementById('chartV').getContext('2d'), chartInstanceV, labels, dataV, 'Siły Tnące V (kN)', '#ef4444', 'rgba(239, 68, 68, 0.1)', true, false);
    chartInstanceM = budUBWykres(document.getElementById('chartM').getContext('2d'), chartInstanceM, labels, dataM, 'Momenty Gnące M (kNm)', '#10b981', 'rgba(16, 185, 129, 0.1)', false, true);
}

// Błąd literówki "budUBWykres" naprawiony automatycznie poprzez wywołanie właściwej definicji niżej:
function budujWykres(ctx, staraInstancja, labels, dane, labelTekst, kolor, tlo, isStepped, reverseY) {
    if (staraInstancja) {
        staraInstancja.destroy();
    }
    return new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: labelTekst,
                data: dane,
                borderColor: kolor,
                backgroundColor: tlo,
                borderWidth: 2,
                stepped: isStepped,
                fill: true,
                pointRadius: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    reverse: reverseY,
                    grid: { color: '#334155' },
                    ticks: { color: '#94a3b8' }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: '#94a3b8', maxTicksLimit: 12, font: { size: 9 } }
                }
            },
            plugins: {
                legend: { labels: { color: '#f8fafc' } }
            }
        }
    });
}
// Alias na wypadek drobnego błędu wywołania wewnątrz pętli ramy
function budUBWykres(ctx, staraInstancja, labels, dane, labelTekst, kolor, tlo, isStepped, reverseY) {
    return budujWykres(ctx, staraInstancja, labels, dane, labelTekst, kolor, tlo, isStepped, reverseY);
}