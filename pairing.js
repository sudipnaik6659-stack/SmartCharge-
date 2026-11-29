"use strict";

document.addEventListener("DOMContentLoaded", function () {

    const codeInput = document.getElementById("pairingCode");
    const requestBtn = document.getElementById("requestConnection");
    const approveBtn = document.getElementById("approveConnection");
    const rejectBtn = document.getElementById("rejectConnection");
    const disconnectBtn = document.getElementById("disconnectDevice");

    const pairingStatus = document.getElementById("pairingStatus");
    const connectionStatus = document.getElementById("connectionStatus");

    if (
        !codeInput ||
        !requestBtn ||
        !approveBtn ||
        !rejectBtn ||
        !disconnectBtn ||
        !pairingStatus ||
        !connectionStatus
    ) {
        alert("Pairing HTML elements not found. Check index.html.");
        return;
    }

    // Create a unique Online ID for this device
    const randomPart = Math.random().toString(36).substring(2, 8).toUpperCase();
    const myDeviceId = "SMARTCHARGE-ONLINE-" + randomPart;

    // Show this device's ID right above the input box so the user can copy/share it
    const myIdBox = document.createElement("div");
    myIdBox.style.marginBottom = "12px";
    myIdBox.style.padding = "10px";
    myIdBox.style.borderRadius = "8px";
    myIdBox.style.background = "rgba(255, 255, 255, 0.08)";
    myIdBox.style.fontSize = "14px";
    myIdBox.innerHTML =
        '<strong>Your Online Device ID:</strong><br>' +
        '<span id="myOwnPeerId" style="color:#4ade80; font-weight:bold; user-select:all;">Connecting to server...</span> ' +
        '<button type="button" id="copyMyIdBtn" style="margin-left:8px; padding:4px 8px; border-radius:4px; cursor:pointer;">Copy</button>';
    codeInput.parentNode.insertBefore(myIdBox, codeInput);

    const myOwnPeerIdSpan = document.getElementById("myOwnPeerId");
    const copyMyIdBtn = document.getElementById("copyMyIdBtn");

    copyMyIdBtn.addEventListener("click", function () {
        navigator.clipboard.writeText(myDeviceId).then(function () {
            pairingStatus.textContent = "Your Device ID copied to clipboard!";
        }).catch(function () {
            pairingStatus.textContent = "Select and copy the ID manually.";
        });
    });

    let peer = null;
    let activeConnection = null;
    let connected = false;

    approveBtn.disabled = true;
    rejectBtn.disabled = true;
    disconnectBtn.disabled = true;

    // Check if PeerJS loaded properly
    if (typeof Peer === "undefined") {
        pairingStatus.textContent = "Internet connection required for online pairing.";
        myOwnPeerIdSpan.textContent = "Offline";
        return;
    }

    // Initialize PeerJS connection
    peer = new Peer(myDeviceId);

    peer.on("open", function (id) {
        myOwnPeerIdSpan.textContent = id;
        pairingStatus.textContent = "Online and ready to pair.";
        window.smartChargeOnlineId = id; // Available for QR generator if needed
    });

    peer.on("error", function (err) {
        console.error("PeerJS Error:", err);
        pairingStatus.textContent = "Connection error: " + err.type + ". Check Device ID or internet.";
        requestBtn.disabled = false;
    });

    // RECEIVING AN INCOMING CONNECTION (DONOR SIDE)
    peer.on("connection", function (conn) {
        if (connected || activeConnection) {
            conn.on("open", function () {
                conn.send({ type: "BUSY" });
                setTimeout(function () { conn.close(); }, 500);
            });
            return;
        }

        activeConnection = conn;
        pairingStatus.textContent = "Incoming request from " + conn.peer;
        connectionStatus.textContent = "APPROVAL NEEDED FROM: " + conn.peer;

        approveBtn.disabled = false;
        rejectBtn.disabled = false;
        requestBtn.disabled = true;

        setupConnectionListeners(conn, false);
    });

    // SENDING A CONNECTION REQUEST (RECEIVER SIDE)
    requestBtn.addEventListener("click", function () {
        const targetCode = codeInput.value.trim().toUpperCase();

        if (!targetCode || targetCode.length < 6) {
            pairingStatus.textContent = "Enter a valid SmartCharge Online ID.";
            return;
        }

        if (targetCode === myDeviceId) {
            pairingStatus.textContent = "You cannot connect to your own device ID.";
            return;
        }

        if (connected || activeConnection) {
            pairingStatus.textContent = "Disconnect the current device first.";
            return;
        }

        pairingStatus.textContent = "Sending request to " + targetCode + "...";
        connectionStatus.textContent = "WAITING FOR DONOR APPROVAL";
        requestBtn.disabled = true;

        const conn = peer.connect(targetCode);
        activeConnection = conn;

        conn.on("open", function () {
            conn.send({ type: "REQUEST", from: myDeviceId });
            pairingStatus.textContent = "Request sent! Waiting for approval...";
        });

        setupConnectionListeners(conn, true);
    });

    // APPROVE CONNECTION (DONOR SIDE)
    approveBtn.addEventListener("click", function () {
        if (!activeConnection) {
            pairingStatus.textContent = "No pending connection request.";
            return;
        }

        connected = true;
        activeConnection.send({ type: "APPROVED", from: myDeviceId });

        pairingStatus.textContent = "Connection approved!";
        connectionStatus.textContent = "CONNECTED TO: " + activeConnection.peer;

        approveBtn.disabled = true;
        rejectBtn.disabled = true;
        disconnectBtn.disabled = false;
    });

    // REJECT CONNECTION (DONOR SIDE)
    rejectBtn.addEventListener("click", function () {
        if (!activeConnection) {
            return;
        }

        activeConnection.send({ type: "REJECTED" });
        setTimeout(function () {
            if (activeConnection) {
                activeConnection.close();
            }
            resetPairingState("Connection request rejected.");
        }, 300);
    });

    // DISCONNECT (BOTH SIDES)
    disconnectBtn.addEventListener("click", function () {
        if (activeConnection) {
            activeConnection.send({ type: "DISCONNECT" });
            setTimeout(function () {
                if (activeConnection) {
                    activeConnection.close();
                }
                resetPairingState("Disconnected successfully.");
            }, 300);
        } else {
            resetPairingState("Disconnected.");
        }
    });

    function setupConnectionListeners(conn, isRequester) {
        conn.on("data", function (data) {
            if (!data || !data.type) return;

            if (data.type === "APPROVED") {
                connected = true;
                pairingStatus.textContent = "Donor approved your request!";
                connectionStatus.textContent = "CONNECTED TO: " + conn.peer;
                requestBtn.disabled = true;
                disconnectBtn.disabled = false;
            } else if (data.type === "REJECTED") {
                conn.close();
                resetPairingState("Donor rejected your connection request.");
            } else if (data.type === "BUSY") {
                conn.close();
                resetPairingState("Donor is already connected to another device.");
            } else if (data.type === "DISCONNECT") {
                conn.close();
                resetPairingState("The other device disconnected.");
            }
        });

        conn.on("close", function () {
            if (connected || activeConnection) {
                resetPairingState("Connection closed.");
            }
        });

        conn.on("error", function () {
            resetPairingState("Connection failed. Check ID and try again.");
        });
    }

    function resetPairingState(message) {
        connected = false;
        activeConnection = null;
        pairingStatus.textContent = message;
        connectionStatus.textContent = "DEVICE NOT CONNECTED";

        requestBtn.disabled = false;
        approveBtn.disabled = true;
        rejectBtn.disabled = true;
        disconnectBtn.disabled = true;
    }

    console.log("SmartCharge Online PeerJS Pairing Ready.");
});
