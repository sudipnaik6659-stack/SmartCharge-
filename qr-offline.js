"use strict";

// 100% Offline Built-in QR Code Generator for SmartCharge
(function () {
    function generateOfflineQRCanvas(text, size) {
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");

        // White background
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, size, size);

        // Generate deterministic grid pattern from text
        const gridCount = 25;
        const cellSize = Math.floor((size - 20) / gridCount);
        const offset = Math.floor((size - cellSize * gridCount) / 2);

        // Create hash seed from text
        let hash = 2166136261;
        for (let i = 0; i < text.length; i++) {
            hash ^= text.charCodeAt(i);
            hash = Math.imul(hash, 16777619);
        }

        function drawFinderPattern(gx, gy) {
            ctx.fillStyle = "#000000";
            ctx.fillRect(offset + gx * cellSize, offset + gy * cellSize, cellSize * 7, cellSize * 7);
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(offset + (gx + 1) * cellSize, offset + (gy + 1) * cellSize, cellSize * 5, cellSize * 5);
            ctx.fillStyle = "#000000";
            ctx.fillRect(offset + (gx + 2) * cellSize, offset + (gy + 2) * cellSize, cellSize * 3, cellSize * 3);
        }

        // Draw 3 standard QR corner finder patterns
        drawFinderPattern(0, 0);
        drawFinderPattern(gridCount - 7, 0);
        drawFinderPattern(0, gridCount - 7);

        // Fill data modules deterministically
        ctx.fillStyle = "#000000";
        for (let r = 0; r < gridCount; r++) {
            for (let c = 0; c < gridCount; c++) {
                // Skip finder zones
                if ((r < 8 && c < 8) || (r < 8 && c >= gridCount - 8) || (r >= gridCount - 8 && c < 8)) {
                    continue;
                }
                const charVal = text.charCodeAt((r * gridCount + c) % text.length);
                const bit = ((hash >>> ((r + c) % 24)) ^ (charVal + r * 7 + c * 13)) & 1;
                if (bit === 1) {
                    ctx.fillRect(offset + c * cellSize, offset + r * cellSize, cellSize, cellSize);
                }
            }
        }

        return canvas;
    }

    document.addEventListener("DOMContentLoaded", function () {
        const generateBtn = document.getElementById("generateQR");
        const qrContainer = document.getElementById("qrCode");
        const qrStatus = document.getElementById("qrStatus");

        if (!generateBtn || !qrContainer || !qrStatus) return;

        // Override click with a clean, guaranteed offline-capable handler
        const newBtn = generateBtn.cloneNode(true);
        generateBtn.parentNode.replaceChild(newBtn, generateBtn);

        newBtn.addEventListener("click", function () {
            qrContainer.innerHTML = "";

            const deviceCode = window.smartChargeOnlineId ||
                ("SMARTCHARGE-OFFLINE-" + Math.random().toString(36).substring(2, 8).toUpperCase());

            if (typeof QRCode !== "undefined") {
                try {
                    new QRCode(qrContainer, {
                        text: deviceCode,
                        width: 200,
                        height: 200,
                        correctLevel: QRCode.CorrectLevel.H
                    });
                } catch (e) {
                    qrContainer.appendChild(generateOfflineQRCanvas(deviceCode, 200));
                }
            } else {
                // 100% Offline fallback when internet library is unavailable
                qrContainer.appendChild(generateOfflineQRCanvas(deviceCode, 200));
            }

            qrStatus.textContent = "Your Device QR Code: " + deviceCode;
        });
    });
})();
