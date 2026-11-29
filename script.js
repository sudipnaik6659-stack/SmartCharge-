
"use strict";

// SMARTCHARGE VERSION 1.2

let currentBattery = null;
let currentMode = null;
let connectionMethod = null;
let shareLimit = 0;
let qrScanner = null;

// HTML Elements
const batteryLevel = document.getElementById("batteryLevel");
const batteryBar = document.getElementById("batteryBar");
const batteryMessage = document.getElementById("batteryMessage");
const checkBattery = document.getElementById("checkBattery");

// SAVE ACTIVITY
function saveActivity(message) {
    try {
        let history = JSON.parse(
            localStorage.getItem("smartcharge_history") || "[]"
        );

        history.unshift({
            message: message,
            date: new Date().toLocaleString()
        });

        history = history.slice(0, 30);

        localStorage.setItem(
            "smartcharge_history",
            JSON.stringify(history)
        );

    } catch (error) {
        console.log("History storage unavailable.");
    }
}

// UPDATE BATTERY
function updateBattery(battery) {
    const percentage = Math.round(battery.level * 100);

    batteryLevel.textContent = percentage;
    batteryBar.style.width = percentage + "%";

    batteryMessage.textContent =
        "Battery level detected: " + percentage + "%";

    if (percentage <= 20) {
        batteryBar.style.background = "#ff5757";
        batteryMessage.textContent =
            "Low battery. Please charge your device.";
    } else {
        batteryBar.style.background = "#42dba3";
    }

    if (battery.charging) {
        batteryMessage.textContent += " | Device is charging.";
    }
}

// READ BATTERY
async function readBattery() {
    if (!navigator.getBattery) {
        batteryLevel.textContent = "--";
        batteryMessage.textContent =
            "Battery API is not supported by this browser.";
        return;
    }

    try {
        currentBattery = await navigator.getBattery();

        updateBattery(currentBattery);

        currentBattery.addEventListener("levelchange", () => {
            updateBattery(currentBattery);
        });

        currentBattery.addEventListener("chargingchange", () => {
            updateBattery(currentBattery);
        });

    } catch (error) {
        batteryLevel.textContent = "--";
        batteryMessage.textContent =
            "Unable to access battery information.";
    }
}

// CHECK BATTERY BUTTON
checkBattery.addEventListener("click", () => {
    if (currentBattery) {
        updateBattery(currentBattery);
    } else {
        readBattery();
    }
});

// DONOR AND RECEIVER MODE
document.querySelectorAll("[data-mode]").forEach(button => {

    button.addEventListener("click", () => {

        currentMode = button.dataset.mode;

        saveActivity("Selected " + currentMode + " mode");

        if (currentMode === "donor") {
            alert(
                "DONOR MODE SELECTED\n\n" +
                "You can prepare to share power.\n" +
                "Actual power transfer is not enabled."
            );
        } else {
            alert(
                "RECEIVER MODE SELECTED\n\n" +
                "You can prepare to receive power.\n" +
                "Actual power transfer is not enabled."
            );
        }
    });
});

// CONNECTION METHODS
document.querySelectorAll("[data-method]").forEach(button => {

    button.addEventListener("click", () => {

        connectionMethod = button.dataset.method;

        saveActivity(
            "Selected " + connectionMethod + " connection"
        );

        if (connectionMethod === "wireless") {
            alert(
                "WIRELESS MODE\n\n" +
                "Compatible reverse wireless charging hardware is required."
            );
        } else {
            alert(
                "USB MODE\n\n" +
                "Compatible USB power hardware is required."
            );
        }
    });
});

// SMART FEATURES
document.querySelectorAll("[data-action]").forEach(button => {

    button.addEventListener("click", () => {

        const action = button.dataset.action;

        if (action === "limit") {
            setShareLimit();
        }

        if (action === "qr") {
            document.getElementById("qrSection").scrollIntoView({
                behavior: "smooth"
            });
        }

        if (action === "history") {
            showHistory();
        }

        if (action === "compatibility") {
            showCompatibility();
        }
    });
});

// SHARE LIMIT
function setShareLimit() {

    if (!currentBattery) {
        alert("Please check your battery first.");
        return;
    }

    const initialBattery = Math.round(
        currentBattery.level * 100
    );

    const value = prompt(
        "Your current battery is " + initialBattery +
        "%.\nHow many percentage points do you want to share?"
    );

    if (value === null || value.trim() === "") {
        return;
    }

    const number = Number(value);

    if (
        !Number.isInteger(number) ||
        number < 1 ||
        number >= initialBattery
    ) {
        alert(
            "Enter a whole number between 1 and " +
            (initialBattery - 1)
        );
        return;
    }

    shareLimit = number;

    const expectedRemaining = initialBattery - shareLimit;

    saveActivity(
        "Share limit selected: " + shareLimit + "%"
    );

    alert(
        "SHARE LIMIT SET\n\n" +
        "Starting Battery: " + initialBattery + "%\n" +
        "Selected Share: " + shareLimit + "%\n" +
        "Expected Remaining: " + expectedRemaining + "%\n\n" +
        "Demo only. No actual power transfer."
    );
}

// SHARING HISTORY
function showHistory() {

    try {
        const history = JSON.parse(
            localStorage.getItem("smartcharge_history") || "[]"
        );

        if (history.length === 0) {
            alert("No activity history available.");
            return;
        }

        const result = history
            .map(item => item.date + "\n" + item.message)
            .join("\n\n");

        alert("SMARTCHARGE HISTORY\n\n" + result);

    } catch (error) {
        alert("History is unavailable.");
    }
}

// DEVICE COMPATIBILITY
function showCompatibility() {

    alert(
        "DEVICE COMPATIBILITY\n\n" +
        "Wireless: Reverse charging hardware required.\n\n" +
        "USB: Compatible power delivery hardware required.\n\n" +
        "Battery API: " +
        (navigator.getBattery ? "Available" : "Not supported") +
        "\n\nActual power transfer is not tested."
    );
}

// GENERATE QR CODE


            // GENERATE QR CODE
document.getElementById("generateQR").addEventListener(
    "click",
    () => {

        const qrContainer = document.getElementById("qrCode");
        const qrStatus = document.getElementById("qrStatus");

        qrContainer.innerHTML = "";

        if (typeof QRCode === "undefined") {
            qrStatus.textContent =
                "QR library not loaded. Check internet connection.";
            return;
        }

        // Use real Online PeerJS ID if ready, otherwise fallback to demo
        const deviceCode = window.smartChargeOnlineId || 
            ("SMARTCHARGE-DEMO-" + Math.random().toString(36).substring(2, 10).toUpperCase());

        new QRCode(qrContainer, {
            text: deviceCode,
            width: 200,
            height: 200,
            correctLevel: QRCode.CorrectLevel.H
        });

        qrStatus.textContent =
            "Your Device QR Code: " + deviceCode;

        saveActivity("Generated Device QR Code: " + deviceCode);
    }
);

// START QR SCANNER
document.getElementById("startScanner").addEventListener(
    "click",
    async () => {

        const result = document.getElementById("scanResult");

        if (qrScanner) {
            result.textContent = "Scanner is already active.";
            return;
        }

        if (typeof Html5Qrcode === "undefined") {
            result.textContent =
                "Scanner library not loaded. Check internet connection.";
            return;
        }

        qrScanner = new Html5Qrcode("qr-reader");

        try {
            await qrScanner.start(
                { facingMode: "environment" },
                { fps: 10, qrbox: { width: 220, height: 220 } },
                (decodedText) => {
                    result.textContent = "Scanned Code: " + decodedText;
                    saveActivity("Scanned QR Code: " + decodedText);

                    // Auto-fill the scanned code into the Pairing Input Box
                    const pairingInput = document.getElementById("pairingCode");
                    if (pairingInput) {
                        pairingInput.value = decodedText.trim();
                    }

                    // Stop scanner automatically after successful scan
                    qrScanner.stop().then(() => {
                        qrScanner.clear();
                        qrScanner = null;
                    }).catch(() => {
                        qrScanner = null;
                    });
                },
                (errorMessage) => {
                    // Ignore continuous scan frame errors
                }
            );
            result.textContent = "Scanning... Point camera at SmartCharge QR Code.";
        } catch (err) {
            result.textContent = "Camera error: " + err;
            qrScanner = null;
        }
    }
);


// STOP QR SCANNER
async function stopQRScanner() {

    if (!qrScanner) {
        return;
    }

    const scanner = qrScanner;
    qrScanner = null;

    try {
        if (scanner.isScanning) {
            await scanner.stop();
        }

        await scanner.clear();

    } catch (error) {
        console.log("Scanner stop error:", error);
    }

    document.getElementById("scanResult").textContent =
        "Scanner stopped.";
}

// STOP BUTTON
document.getElementById("stopScanner").addEventListener(
    "click",
    stopQRScanner
);

// START APPLICATION
readBattery();

console.log("SmartCharge Version 1.2 Loaded");
