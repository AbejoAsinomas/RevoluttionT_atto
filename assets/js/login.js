// assets/js/login.js
(() => {
    'use strict';

    // -------- Endpoints --------
    const API = {
        ME: '../api/login/auth_me.php',
        LOGIN_REQ: '../api/login/auth_login_request.php',
        LOGIN_VERIFY: '../api/login/auth_login_verify.php',
        LOGIN_RESEND: '../api/login/auth_login_resend.php',
        LOGOUT: '../api/login/auth_logout.php'
    };


    // -------- Refs --------
    const alertBox = document.getElementById('alertBox');
    const loginForm = document.getElementById('loginForm');
    const codeForm = document.getElementById('codeForm');

    const emailInput = document.getElementById('email');
    const rememberCb = document.getElementById('rememberMe');

    const emailEcho = document.getElementById('emailEcho');
    const codeInput = document.getElementById('codigo');
    const btnResend = document.getElementById('btnResend');
    const resendTimer = document.getElementById('resendTimer');
    const btnBack = document.getElementById('btnBack');
    const yearEl = document.getElementById('year');

    // -------- State --------
    let currentEmail = '';
    let rememberMe = false;
    let cooldown = 0;
    let timerId = null;

    // -------- Helpers --------
    function showAlert(message, type = 'info') {
        // type: primary | secondary | success | danger | warning | info | light | dark
        alertBox.innerHTML = message
            ? `<div class="alert alert-${type} mb-0" role="alert">${message}</div>`
            : '';
    }

    function switchTo(step) {
        if (step === 'code') {
            loginForm.classList.add('d-none');
            codeForm.classList.remove('d-none');
            showAlert('Si el correo es válido, te enviamos un código.', 'info');
            codeInput.value = '';
            codeInput.focus();
        } else {
            codeForm.classList.add('d-none');
            loginForm.classList.remove('d-none');
            showAlert('');
            emailInput.focus();
        }
    }

    async function post(url, data) {
        const res = await fetch(url, {
            method: 'POST',
            headers: { 'Accept': 'application/json' },
            body: new URLSearchParams(data)
        });
        const json = await res.json().catch(() => ({}));
        return { ok: (res.ok && json?.ok), status: res.status, data: json };
    }

    function startCooldown(seconds = 60) {
        cooldown = seconds;
        btnResend.disabled = true;
        resendTimer.textContent = `(${cooldown}s)`;
        if (timerId) clearInterval(timerId);
        timerId = setInterval(() => {
            cooldown -= 1;
            if (cooldown <= 0) {
                clearInterval(timerId);
                btnResend.disabled = false;
                resendTimer.textContent = '';
            } else {
                resendTimer.textContent = `(${cooldown}s)`;
            }
        }, 1000);
    }

    // -------- Events --------
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        // HTML5 validation
        if (!loginForm.checkValidity()) {
            loginForm.classList.add('was-validated');
            return;
        }

        currentEmail = (emailInput.value || '').trim();
        rememberMe = !!rememberCb.checked;
        emailEcho.textContent = currentEmail;

        // Paso 1: solicitar OTP (respuesta neutral siempre)
        await post(API.LOGIN_REQ, { correo: currentEmail, rememberMe });

        // UI → paso 2
        switchTo('code');
        startCooldown(60);
    });

    codeForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        // Validación del código (6 dígitos)
        const code = (codeInput.value || '').replace(/\D+/g, '');
        if (!/^\d{6}$/.test(code)) {
            codeForm.classList.add('was-validated');
            showAlert('El código debe tener 6 dígitos.', 'danger');
            codeInput.focus();
            return;
        }

        const { ok, data } = await post(API.LOGIN_VERIFY, {
            correo: currentEmail,
            codigo: code,
            rememberMe
        });

        if (ok) {
            const dest = data?.redirect || '../html/home.html';
            window.location.href = dest;
            return;
        }
        showAlert('Código inválido o expirado.', 'danger');
    });

    btnResend.addEventListener('click', async () => {
        if (!currentEmail || btnResend.disabled) return;
        btnResend.disabled = true;
        await post(API.LOGIN_RESEND, { correo: currentEmail });
        startCooldown(60);
        showAlert('Si el correo es válido, te reenviamos un código.', 'info');
    });

    btnBack.addEventListener('click', () => {
        switchTo('login');
    });

    // Footer year
    yearEl.textContent = new Date().getFullYear();

    // Autologin (sesión o remember token)
    (async () => {
        try {
            const res = await fetch(API.ME, { headers: { 'Accept': 'application/json' } });
            if (res.ok) {
                const j = await res.json();
                if (j?.ok) {
                    window.location.href = '../html/home.html';
                }
            }
        } catch (err) {/* noop */ }
    })();
})();
