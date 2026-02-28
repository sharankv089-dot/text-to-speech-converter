/**
 * Soniq - Text-to-Speech Converter
 * Powered by VoiceRSS API
 */

const API_KEY = '35b2bddeffa04d37944c5d142ae6b616';

// DOM Elements
const textInput = document.getElementById('text-input');
const charCounter = document.getElementById('char-counter');
const languageSelect = document.getElementById('language-select');
const voiceSelect = document.getElementById('voice-select');
const rateSlider = document.getElementById('rate-slider');
const rateVal = document.getElementById('rate-val');
const pitchSlider = document.getElementById('pitch-slider');
const pitchVal = document.getElementById('pitch-val');
const convertBtn = document.getElementById('convert-btn');
const clearBtn = document.getElementById('clear-btn');
const pasteBtn = document.getElementById('paste-btn');
const loader = document.getElementById('loader');
const resultSection = document.getElementById('result-section');
const audioPlayer = document.getElementById('audio-player');
const downloadBtn = document.getElementById('download-btn');
const themeToggle = document.getElementById('theme-toggle');
const toast = document.getElementById('toast');

// Character limits
const MAX_CHARS = 10000;

/**
 * Initialize Event Listeners
 */
function init() {
    // Character Counter
    textInput.addEventListener('input', () => {
        const length = textInput.value.length;
        charCounter.textContent = `${length} / ${MAX_CHARS}`;
        if (length >= MAX_CHARS) {
            charCounter.style.color = '#ef4444';
        } else {
            charCounter.style.color = 'var(--text-muted)';
        }
    });

    // Slider value displays
    rateSlider.addEventListener('input', () => {
        rateVal.textContent = rateSlider.value;
    });

    pitchSlider.addEventListener('input', () => {
        pitchVal.textContent = pitchSlider.value;
    });

    // Action Buttons
    convertBtn.addEventListener('click', handleConvert);

    clearBtn.addEventListener('click', () => {
        textInput.value = '';
        charCounter.textContent = `0 / ${MAX_CHARS}`;
        resultSection.classList.add('hidden');
    });

    pasteBtn.addEventListener('click', async () => {
        try {
            const text = await navigator.clipboard.readText();
            textInput.value += text;
            textInput.dispatchEvent(new Event('input'));
        } catch (err) {
            showToast("Couldn't access clipboard.");
        }
    });

    // Theme Toggle
    themeToggle.addEventListener('click', () => {
        document.body.classList.toggle('light-mode');
        const icon = themeToggle.querySelector('i');
        if (document.body.classList.contains('light-mode')) {
            icon.className = 'fa-solid fa-sun';
        } else {
            icon.className = 'fa-solid fa-moon';
        }
    });
}

/**
 * Handle Conversion Process
 */
async function handleConvert() {
    const text = textInput.value.trim();

    if (!text) {
        showToast("Please enter some text first.");
        return;
    }

    if (text.length > MAX_CHARS) {
        showToast("Text exceeds character limit.");
        return;
    }

    // UI Feedback: Loading
    toggleLoading(true);
    resultSection.classList.add('hidden');

    try {
        const lang = languageSelect.value;
        const voice = voiceSelect.value;
        const speed = rateSlider.value;
        const pitch = pitchSlider.value;

        // Construct API URL
        // VoiceRSS params: src, hl, v, r, c, f, ssml, b64
        // Rate (r) range: -10 to 10. Pitch (p) range: -10 to 10
        const url = `https://api.voicerss.org/?key=${API_KEY}&src=${encodeURIComponent(text)}&hl=${lang}&v=${voice}&r=${speed}&p=${pitch}&c=MP3&f=44khz_16bit_stereo`;

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error('API Request Failed');
        }

        const blob = await response.blob();

        // VoiceRSS returns error messages inside the blob for certain errors (like invalid key)
        // Check if blob is very small (potentially just "ERROR: ...")
        if (blob.size < 100) {
            const errorMsg = await blob.text();
            if (errorMsg.startsWith('ERROR:')) {
                if (errorMsg.includes('The account is inactive')) {
                    throw new Error('Your VoiceRSS account is inactive. Please log in to your VoiceRSS dashboard and verify your email or check your API key status.');
                }
                throw new Error(errorMsg);
            }
        }

        const audioUrl = URL.createObjectURL(blob);

        // Set Audio Source
        audioPlayer.src = audioUrl;
        downloadBtn.href = audioUrl;
        downloadBtn.download = `soniq-speech-${Date.now()}.mp3`;

        // Show Results
        resultSection.classList.remove('hidden');
        audioPlayer.play().catch(e => console.log("Auto-play prevented"));
        showToast("Speech generated successfully!", true);

    } catch (error) {
        console.error('Soniq Error Details:', error);

        let displayError = error.message;
        if (error.message.includes('Failed to fetch')) {
            displayError = "Network Error: This might be due to CORS or running the file locally via file://. Try opening with a local server (like Live Server in VS Code).";
        }

        showToast(`${displayError}`);
    } finally {
        toggleLoading(false);
    }
}

/**
 * UI Helper: Toggle Loading State
 */
function toggleLoading(isLoading) {
    if (isLoading) {
        convertBtn.classList.add('hidden');
        loader.classList.remove('hidden');
    } else {
        convertBtn.classList.remove('hidden');
        loader.classList.add('hidden');
    }
}

/**
 * UI Helper: Show Toast Notification
 */
function showToast(message, isSuccess = false) {
    toast.textContent = message;
    toast.className = `toast ${isSuccess ? 'success' : ''}`;
    toast.classList.remove('hidden');

    setTimeout(() => {
        toast.classList.add('hidden');
    }, 4000);
}

// Start application
init();
