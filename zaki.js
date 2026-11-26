
let mortgageChart = null;
let depositChart = null;

let mortgageRows = [];
let depositRows = [];

const formatMoney = (value, currency) => {
    return Number(value).toLocaleString("ru-RU", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }) + " " + currency;
};

// Переключение между калькуляторами
function showTab(tabName, button) {
    document.querySelectorAll(".calculator").forEach(section => {
        section.classList.add("hidden");
    });

    document.getElementById(tabName).classList.remove("hidden");

    document.querySelectorAll(".tab").forEach(tab => {
        tab.classList.remove("active");
    });

    button.classList.add("active");

    setTimeout(() => {
        if (tabName === "mortgage" && mortgageChart) {
            mortgageChart.resize();
        }

        if (tabName === "deposit" && depositChart) {
            depositChart.resize();
        }
    }, 50);
}

// Проверка числовых значений
function getNumber(id, min, max) {
    const value = document.getElementById(id).value.trim();

    if (value === "" || !Number.isFinite(Number(value))) {
        throw new Error("Заполните все поля корректными числами.");
    }

    const number = Number(value);

    if (number < min || number > max) {
        throw new Error(
            `Значение должно быть от ${min} до ${max}.`
        );
    }

    return number;
}

// ИПОТЕКА
function calculateMortgage() {
    try {
        const amount = getNumber("loanAmount", 1, 1e12);
        const annualRate = getNumber("loanRate", 0, 100);
        const years = getNumber("loanYears", 1, 50);

        const currency = document.getElementById("currency").value;

        const months = years * 12;
        const monthlyRate = annualRate / 1200;

        // Формула аннуитетного платежа
        const payment = monthlyRate === 0
            ? amount / months
            : amount * monthlyRate /
              (1 - Math.pow(1 + monthlyRate, -months));

        let balance = amount;
        let totalInterest = 0;

        mortgageRows = [];

        for (let month = 1; month <= months; month++) {

            const startBalance = balance;

            const interest = startBalance * monthlyRate;

            const principal = Math.min(
                startBalance,
                payment - interest
            );

            const actualPayment = principal + interest;

            balance = Math.max(0, startBalance - principal);

            totalInterest += interest;

            mortgageRows.push({
                month,
                payment: actualPayment,
                principal,
                interest,
                balance
            });
        }

        const total = amount + totalInterest;

        document.getElementById("monthlyPayment").textContent =
            formatMoney(payment, currency);

        document.getElementById("overpayment").textContent =
            formatMoney(totalInterest, currency);

        document.getElementById("totalPayment").textContent =
            formatMoney(total, currency);

        renderMortgageTable(currency);
        renderMortgageChart();

    } catch (error) {
        alert(error.message);
    }
}

// Таблица ипотеки
function renderMortgageTable(currency) {
    const tbody = document.getElementById("mortgageTable");

    tbody.innerHTML = mortgageRows.map(row => `
        <tr>
            <td>${row.month}</td>
            <td>${formatMoney(row.payment, currency)}</td>
            <td>${formatMoney(row.principal, currency)}</td>
            <td>${formatMoney(row.interest, currency)}</td>
            <td>${formatMoney(row.balance, currency)}</td>
        </tr>
    `).join("");
}

// График ипотеки
function renderMortgageChart() {
    const ctx = document.getElementById("mortgageChart");

    if (mortgageChart) {
        mortgageChart.destroy();
    }

    mortgageChart = new Chart(ctx, {
        type: "line",

        data: {
            labels: mortgageRows.map(row => `Месяц ${row.month}`),

            datasets: [
                {
                    label: "Основной долг",
                    data: mortgageRows.map(row => row.principal),
                    borderColor: "#4f46e5",
                    backgroundColor: "#4f46e522",
                    fill: true,
                    tension: 0.3
                },
                {
                    label: "Проценты",
                    data: mortgageRows.map(row => row.interest),
                    borderColor: "#f59e0b",
                    backgroundColor: "#f59e0b22",
                    fill: true,
                    tension: 0.3
                },
                {
                    label: "Остаток долга",
                    data: mortgageRows.map(row => row.balance),
                    borderColor: "#ef4444",
                    backgroundColor: "transparent",
                    fill: false,
                    tension: 0.3
                }
            ]
        },

        options: {
            responsive: true,
            interaction: {
                mode: "index",
                intersect: false
            },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: context =>
                            context.dataset.label + ": " +
                            Number(context.raw).toLocaleString("ru-RU", {
                                maximumFractionDigits: 2
                            })
                    }
                }
            },
            scales: {
                x: {
                    title: {
                        display: true,
                        text: "Месяцы"
                    }
                },
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}

// ВКЛАДЫ
function calculateDeposit() {
    try {
        const amount = getNumber("depositAmount", 0, 1e12);
        const annualRate = getNumber("depositRate", 0, 100);
        const years = getNumber("depositYears", 1, 50);

        const currency = document.getElementById("depositCurrency").value;
        const capitalization =
            document.getElementById("capitalization").value;

        const months = years * 12;
        const monthlyRate = annualRate / 1200;

        let balance = amount;
        let accruedInterest = 0;
        let totalInterest = 0;

        depositRows = [];

        for (let month = 1; month <= months; month++) {

            const startBalance = balance;

            // Без капитализации проценты начисляются
            // только на первоначальную сумму.
            const interestBase =
                capitalization === "none" ? amount : balance;

            const interest = interestBase * monthlyRate;

            accruedInterest += interest;

            let creditedInterest = 0;

            let capitalizationPeriod = false;

            if (capitalization === "monthly") {
                capitalizationPeriod = true;
            } else if (capitalization === "quarterly") {
                capitalizationPeriod = month % 3 === 0;
            } else if (capitalization === "yearly") {
                capitalizationPeriod = month % 12 === 0;
            }

            if (capitalizationPeriod) {
                creditedInterest = accruedInterest;
                balance += creditedInterest;
                accruedInterest = 0;
            }

            totalInterest += interest;

            depositRows.push({
                month,
                startBalance,
                interest,
                creditedInterest,
                balance: balance + accruedInterest
            });
        }

        const total = amount + totalInterest;

        document.getElementById("depositTotal").textContent =
            formatMoney(total, currency);

        document.getElementById("depositProfit").textContent =
            formatMoney(totalInterest, currency);

        document.getElementById("depositInitial").textContent =
            formatMoney(amount, currency);

        renderDepositTable(currency);
        renderDepositChart();

    } catch (error) {
        alert(error.message);
    }
}

// Таблица вкладов
function renderDepositTable(currency) {
    const tbody = document.getElementById("depositTable");

    tbody.innerHTML = depositRows.map(row => `
        <tr>
            <td>${row.month}</td>
            <td>${formatMoney(row.startBalance, currency)}</td>
            <td>${formatMoney(row.interest, currency)}</td>
            <td>${formatMoney(row.balance, currency)}</td>
        </tr>
    `).join("");
}

// График вкладов
function renderDepositChart() {
    const ctx = document.getElementById("depositChart");

    if (depositChart) {
        depositChart.destroy();
    }

    depositChart = new Chart(ctx, {
        type: "line",

        data: {
            labels: depositRows.map(row => `Месяц ${row.month}`),

            datasets: [
                {
                    label: "Рост вклада",
                    data: depositRows.map(row => row.balance),
                    borderColor: "#059669",
                    backgroundColor: "#05966933",
                    fill: true,
                    tension: 0.3
                },
                {
                    label: "Начисленные проценты за месяц",
                    data: depositRows.map(row => row.interest),
                    borderColor: "#f59e0b",
                    backgroundColor: "transparent",
                    tension: 0.3,
                    yAxisID: "y1"
                }
            ]
        },

        options: {
            responsive: true,
            interaction: {
                mode: "index",
                intersect: false
            },
            scales: {
                x: {
                    title: {
                        display: true,
                        text: "Месяцы"
                    }
                },
                y: {
                    beginAtZero: true,
                    position: "left"
                },
                y1: {
                    beginAtZero: true,
                    position: "right",
                    grid: {
                        drawOnChartArea: false
                    }
                }
            }
        }
    });
}

// ЭКСПОРТ CSV
function exportCSV(type) {
    let rows;
    let headers;
    let currency;

    if (type === "mortgage") {
        rows = mortgageRows;
        currency = document.getElementById("currency").value;

        headers = [
            "Месяц",
            "Платёж",
            "Основной долг",
            "Проценты",
            "Остаток долга"
        ];
    } else {
        rows = depositRows;
        currency = document.getElementById("depositCurrency").value;

        headers = [
            "Месяц",
            "Начальная сумма",
            "Начисленные проценты",
            "Итоговая сумма"
        ];
    }

    if (rows.length === 0) {
        alert("Сначала выполните расчёт!");
        return;
    }

    let csv = "\uFEFF" + headers.join(";") + "\n";

    rows.forEach(row => {
        let values;

        if (type === "mortgage") {
            values = [
                row.month,
                row.payment,
                row.principal,
                row.interest,
                row.balance
            ];
        } else {
            values = [
                row.month,
                row.startBalance,
                row.interest,
                row.balance
            ];
        }

        csv += values.map(value =>
            Number(value).toFixed(2).replace(".", ",")
        ).join(";") + "\n";
    });

    const blob = new Blob([csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = type === "mortgage"
        ? "mortgage_schedule.csv"
        : "deposit_schedule.csv";

    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Первоначальный расчёт
calculateMortgage();
calculateDeposit();
