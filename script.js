const frameCountInput = document.getElementById("frameCount");
const referenceStringInput = document.getElementById("referenceString");
const frameCountError = document.getElementById("frameCountError");
const referenceStringError = document.getElementById("referenceStringError");
const messageBox = document.getElementById("message");
const sheetIndicator = document.getElementById("sheetIndicator");
const compareBody = document.getElementById("compareBody");

const MAX_FRAME_COUNT = 12;
const MAX_REFERENCE_LENGTH = 60;

const themeSwitch = document.getElementById("themeSwitch");
const prefersDarkQuery = window.matchMedia("(prefers-color-scheme: dark)");
let themeManuallySet = false;

function applyTheme(isDark) {
    document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
    themeSwitch.setAttribute("aria-checked", String(isDark));
}

applyTheme(prefersDarkQuery.matches);

themeSwitch.addEventListener("click", () => {
    themeManuallySet = true;
    const isDark = document.documentElement.getAttribute("data-theme") !== "dark";
    applyTheme(isDark);
});

if (typeof prefersDarkQuery.addEventListener === "function") {
    prefersDarkQuery.addEventListener("change", (event) => {
        if (!themeManuallySet) {
            applyTheme(event.matches);
        }
    });
}

const tabs = Array.from(document.querySelectorAll(".tab"));
const panels = {
    fifo: document.getElementById("fifoPanel"),
    lru: document.getElementById("lruPanel"),
    compare: document.getElementById("comparePanel")
};
const tabLabels = { fifo: "Sheet A", lru: "Sheet B", compare: "Sheet C" };

const fifoSelectors = {
    faults: document.getElementById("fifoFaults"),
    hits: document.getElementById("fifoHits"),
    hitRate: document.getElementById("fifoHitRate"),
    faultRate: document.getElementById("fifoFaultRate"),
    faultsSummary: document.getElementById("fifoFaultsSummary"),
    hitsSummary: document.getElementById("fifoHitsSummary"),
    frameTableWrap: document.getElementById("fifoFrameTableWrap"),
    timelineWrap: document.getElementById("fifoTimelineWrap"),
    meta: document.getElementById("fifoMeta")
};

const lruSelectors = {
    faults: document.getElementById("lruFaults"),
    hits: document.getElementById("lruHits"),
    hitRate: document.getElementById("lruHitRate"),
    faultRate: document.getElementById("lruFaultRate"),
    faultsSummary: document.getElementById("lruFaultsSummary"),
    hitsSummary: document.getElementById("lruHitsSummary"),
    frameTableWrap: document.getElementById("lruFrameTableWrap"),
    timelineWrap: document.getElementById("lruTimelineWrap"),
    meta: document.getElementById("lruMeta")
};

const lastResults = { fifo: null, lru: null };

document.getElementById("runBothBtn").addEventListener("click", () => handleRun("both"));
document.getElementById("fifoBtn").addEventListener("click", () => handleRun("fifo"));
document.getElementById("lruBtn").addEventListener("click", () => handleRun("lru"));
document.getElementById("resetBtn").addEventListener("click", resetAll);

tabs.forEach((tab) => {
    tab.addEventListener("click", () => setActiveTab(tab.dataset.tab));
});

document.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
        frameCountInput.value = chip.dataset.frames;
        referenceStringInput.value = chip.dataset.ref;
        clearFieldErrors();
        clearMessage();
    });
});

referenceStringInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
        handleRun("both");
    }
});

[frameCountInput, referenceStringInput].forEach((input) => {
    input.addEventListener("input", () => {
        input.classList.remove("has-error");
        (input === frameCountInput ? frameCountError : referenceStringError).textContent = "";
    });
});

function setActiveTab(name) {
    tabs.forEach((tab) => {
        const isActive = tab.dataset.tab === name;
        tab.setAttribute("aria-selected", String(isActive));
    });
    Object.entries(panels).forEach(([key, panel]) => {
        const isActive = key === name;
        panel.classList.toggle("hidden", !isActive);
        if (isActive) {
            panel.removeAttribute("hidden");
        } else {
            panel.setAttribute("hidden", "");
        }
    });
    sheetIndicator.textContent = `${tabLabels[name]} · ${name === "compare" ? "Compare" : name.toUpperCase()}`;
}

function showMessage(text) {
    messageBox.textContent = text;
    messageBox.className = "message success";
}

function clearMessage() {
    messageBox.textContent = "";
    messageBox.className = "message hidden";
}

function setFieldError(input, errorEl, text) {
    input.classList.add("has-error");
    errorEl.textContent = text;
}

function clearFieldErrors() {
    frameCountInput.classList.remove("has-error");
    referenceStringInput.classList.remove("has-error");
    frameCountError.textContent = "";
    referenceStringError.textContent = "";
}

function validateInputs() {
    clearFieldErrors();
    let valid = true;

    const frameRaw = frameCountInput.value.trim();
    let frameCount = null;

    if (!frameRaw) {
        setFieldError(frameCountInput, frameCountError, "Enter a frame count.");
        valid = false;
    } else if (!/^\d+$/.test(frameRaw) || Number.parseInt(frameRaw, 10) <= 0) {
        setFieldError(frameCountInput, frameCountError, "Use a whole number greater than 0.");
        valid = false;
    } else {
        const parsedFrameCount = Number.parseInt(frameRaw, 10);
        if (parsedFrameCount > MAX_FRAME_COUNT) {
            setFieldError(
                frameCountInput,
                frameCountError,
                `Use ${MAX_FRAME_COUNT} frames or fewer so the frame table stays readable.`
            );
            valid = false;
        } else {
            frameCount = parsedFrameCount;
        }
    }

    const refRaw = referenceStringInput.value.trim();
    let pages = null;

    if (!refRaw) {
        setFieldError(referenceStringInput, referenceStringError, "Enter at least one page reference.");
        valid = false;
    } else {
        const tokens = refRaw.split(/\s+/);

        if (tokens.length > MAX_REFERENCE_LENGTH) {
            setFieldError(
                referenceStringInput,
                referenceStringError,
                `Use ${MAX_REFERENCE_LENGTH} references or fewer so the tables stay readable.`
            );
            valid = false;
        } else {
            const isNumberToken = (token) => /^\d+$/.test(token);
            const isLetterToken = (token) => /^[A-Za-z]+$/.test(token);

            const invalidToken = tokens.find((token) => !isNumberToken(token) && !isLetterToken(token));

            if (invalidToken !== undefined) {
                setFieldError(
                    referenceStringInput,
                    referenceStringError,
                    `"${invalidToken}" isn't valid — each entry must be a whole number or a word made only of letters, not a mix of both.`
                );
                valid = false;
            } else {
                const hasNumbers = tokens.some(isNumberToken);
                const hasLetters = tokens.some(isLetterToken);

                if (hasNumbers && hasLetters) {
                    setFieldError(
                        referenceStringInput,
                        referenceStringError,
                        "Use either all numbers or all letters in the reference string — not both."
                    );
                    valid = false;
                } else {
                    pages = tokens;
                }
            }
        }
    }

    if (!valid) {
        return null;
    }

    return { frameCount, pages };
}

function formatRate(numerator, denominator) {
    if (denominator === 0) {
        return "0.00%";
    }
    return `${((numerator / denominator) * 100).toFixed(2)}%`;
}

function getRunSignature(frameCount, pages) {
    return `${frameCount}::${pages.join(",")}`;
}

function runFIFO(frameCount, pages) {
    const frames = Array(frameCount).fill(null);
    const queue = [];
    const frameHistory = Array.from({ length: frameCount }, () => []);
    const timeline = [];
    let hits = 0;
    let faults = 0;

    pages.forEach((page) => {
        const hitFrameIndex = frames.indexOf(page);
        const hit = hitFrameIndex !== -1;
        let changedFrameIndex = -1;

        if (hit) {
            hits += 1;
        } else {
            faults += 1;
            const emptySlot = frames.indexOf(null);

            if (emptySlot !== -1) {
                frames[emptySlot] = page;
                changedFrameIndex = emptySlot;
                queue.unshift(page);
            } else {
                const removed = queue.pop();
                const removedIndex = frames.indexOf(removed);
                if (removedIndex !== -1) {
                    frames[removedIndex] = page;
                    changedFrameIndex = removedIndex;
                }
                queue.unshift(page);
            }
        }

        for (let index = 0; index < frameCount; index += 1) {
            frameHistory[index].push(frames[index] === null ? "" : frames[index]);
        }

        timeline.push({
            step: page,
            hitFrameIndex,
            changedFrameIndex,
            state: queue.slice(),
            status: hit ? "Hit" : "Fault"
        });
    });

    return {
        algorithm: "FIFO",
        frameCount,
        pages,
        hits,
        faults,
        hitRate: formatRate(hits, pages.length),
        faultRate: formatRate(faults, pages.length),
        frameHistory,
        timeline,
        signature: getRunSignature(frameCount, pages)
    };
}

function runLRU(frameCount, pages) {
    const frames = Array(frameCount).fill(null);
    const stack = [];
    const frameHistory = Array.from({ length: frameCount }, () => []);
    const timeline = [];
    let hits = 0;
    let faults = 0;

    pages.forEach((page) => {
        const hitFrameIndex = frames.indexOf(page);
        const hit = hitFrameIndex !== -1;
        let changedFrameIndex = -1;

        if (hit) {
            hits += 1;
            const existingIndex = stack.indexOf(page);
            if (existingIndex !== -1) {
                stack.splice(existingIndex, 1);
            }
            stack.unshift(page);
        } else {
            faults += 1;
            const emptySlot = frames.indexOf(null);

            if (emptySlot !== -1) {
                frames[emptySlot] = page;
                changedFrameIndex = emptySlot;
                stack.unshift(page);
            } else {
                const lruPage = stack.pop();
                const replacedIndex = frames.indexOf(lruPage);
                if (replacedIndex !== -1) {
                    frames[replacedIndex] = page;
                    changedFrameIndex = replacedIndex;
                }
                stack.unshift(page);
            }
        }

        for (let index = 0; index < frameCount; index += 1) {
            frameHistory[index].push(frames[index] === null ? "" : frames[index]);
        }

        timeline.push({
            step: page,
            hitFrameIndex,
            changedFrameIndex,
            state: stack.slice(),
            status: hit ? "Hit" : "Fault"
        });
    });

    return {
        algorithm: "LRU",
        frameCount,
        pages,
        hits,
        faults,
        hitRate: formatRate(hits, pages.length),
        faultRate: formatRate(faults, pages.length),
        frameHistory,
        timeline,
        signature: getRunSignature(frameCount, pages)
    };
}

function createStamp(status) {
    const stamp = document.createElement("span");
    stamp.className = `stamp small stamp-${status === "Hit" ? "hit" : "fault"}`;
    stamp.textContent = status;
    return stamp;
}

function createFrameTable(result) {
    const table = document.createElement("table");
    const head = document.createElement("thead");
    const headRow = document.createElement("tr");

    const corner = document.createElement("th");
    corner.textContent = "Frames / Ref";
    headRow.appendChild(corner);

    result.pages.forEach((page, index) => {
        const header = document.createElement("th");
        const stepNo = document.createElement("span");
        stepNo.className = "step-no";
        stepNo.textContent = `Step ${index + 1}`;
        const refVal = document.createElement("span");
        refVal.className = "ref-val";
        refVal.textContent = page;
        header.appendChild(stepNo);
        header.appendChild(refVal);
        if (result.timeline[index].status === "Hit") {
            header.classList.add("cell-hit");
        }
        headRow.appendChild(header);
    });

    head.appendChild(headRow);
    table.appendChild(head);

    const body = document.createElement("tbody");

    result.frameHistory.forEach((frameValues, index) => {
        const row = document.createElement("tr");
        const label = document.createElement("th");
        label.className = "row-label";
        label.textContent = `Frame ${index + 1}`;
        row.appendChild(label);

        frameValues.forEach((value, stepIndex) => {
            const cell = document.createElement("td");
            cell.textContent = value === "" ? "" : value;
            const step = result.timeline[stepIndex];
            if (step && step.status === "Hit" && step.hitFrameIndex === index) {
                cell.classList.add("cell-hit");
            } else if (step && step.status === "Fault" && step.changedFrameIndex === index) {
                cell.classList.add("cell-fault");
            }
            row.appendChild(cell);
        });

        body.appendChild(row);
    });

    const statusRow = document.createElement("tr");
    const statusLabel = document.createElement("th");
    statusLabel.className = "row-label";
    statusLabel.textContent = "Status";
    statusRow.appendChild(statusLabel);

    result.timeline.forEach((step) => {
        const cell = document.createElement("td");
        cell.appendChild(createStamp(step.status));
        statusRow.appendChild(cell);
    });

    body.appendChild(statusRow);
    table.appendChild(body);
    return table;
}

function createTimeline(result) {
    const wrapper = document.createElement("div");
    wrapper.className = "timeline-grid";

    const isFifo = result.algorithm === "FIFO";
    const topCaptionText = isFifo ? "newest arrival" : "most recently used";
    const bottomCaptionText = isFifo ? "evicts next (oldest arrival)" : "evicts next (least recently used)";

    result.timeline.forEach((entry, index) => {
        const card = document.createElement("section");
        card.className = "timeline-step";
        card.style.animationDelay = `${index * 40}ms`;

        const header = document.createElement("header");
        const stepLabel = document.createElement("span");
        stepLabel.className = "step-label";
        stepLabel.textContent = `#${index + 1} · ${entry.step}`;
        header.appendChild(stepLabel);
        header.appendChild(createStamp(entry.status));
        card.appendChild(header);

        const slots = document.createElement("div");
        slots.className = "timeline-slots";

        const topCaption = document.createElement("span");
        topCaption.className = "slot-caption";
        topCaption.textContent = topCaptionText;
        slots.appendChild(topCaption);

        const list = document.createElement("ul");
        const state = entry.state;

        state.forEach((value, stateIndex) => {
            const item = document.createElement("li");
            item.textContent = value;

            if (stateIndex === 0) {
                item.classList.add("top");
            }

            if (entry.status === "Fault" && stateIndex === 0) {
                item.classList.add("animate-in");
            }

            list.appendChild(item);
        });

        slots.appendChild(list);

        const bottomCaption = document.createElement("span");
        bottomCaption.className = "slot-caption";
        bottomCaption.textContent = bottomCaptionText;
        slots.appendChild(bottomCaption);

        card.appendChild(slots);
        wrapper.appendChild(card);
    });

    return wrapper;
}

function renderResult(result, selectors) {
    selectors.faults.textContent = result.faults;
    selectors.hits.textContent = result.hits;
    selectors.hitRate.textContent = result.hitRate;
    selectors.faultRate.textContent = result.faultRate;
    selectors.faultsSummary.textContent = result.faults;
    selectors.hitsSummary.textContent = result.hits;
    selectors.meta.textContent = `${result.algorithm} · ${result.frameCount} frame${result.frameCount === 1 ? "" : "s"} · ${result.pages.length} reference${result.pages.length === 1 ? "" : "s"}`;

    selectors.frameTableWrap.innerHTML = "";
    selectors.frameTableWrap.appendChild(createFrameTable(result));

    selectors.timelineWrap.innerHTML = "";
    selectors.timelineWrap.appendChild(createTimeline(result));
}

function renderCompare() {
    const fifo = lastResults.fifo;
    const lru = lastResults.lru;

    if (!fifo || !lru) {
        compareBody.innerHTML = "";
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent = "Run both FIFO and LRU (or click \"Run both\") to compare fault rates side by side.";
        compareBody.appendChild(empty);
        return;
    }

    if (fifo.signature !== lru.signature) {
        compareBody.innerHTML = "";
        const mismatch = document.createElement("div");
        mismatch.className = "empty-state";
        mismatch.innerHTML = `FIFO and LRU were run with different inputs, so comparing them wouldn't be a fair match.<br>
            FIFO ran with ${fifo.frameCount} frame${fifo.frameCount === 1 ? "" : "s"} on "${fifo.pages.join(" ")}".<br>
            LRU ran with ${lru.frameCount} frame${lru.frameCount === 1 ? "" : "s"} on "${lru.pages.join(" ")}".<br>
            Click "Run both" (or re-run the other algorithm with the same frame count and reference string) to compare.`;
        compareBody.appendChild(mismatch);
        return;
    }

    compareBody.innerHTML = "";

    const verdict = document.createElement("p");
    verdict.className = "compare-verdict";
    if (fifo.faults === lru.faults) {
        verdict.textContent = `Even match — both algorithms produced ${fifo.faults} faults out of ${fifo.pages.length} references.`;
    } else {
        const better = fifo.faults < lru.faults ? "FIFO" : "LRU";
        const diff = Math.abs(fifo.faults - lru.faults);
        verdict.textContent = `${better} wins this run, with ${diff} fewer page fault${diff === 1 ? "" : "s"} than the other algorithm.`;
    }
    compareBody.appendChild(verdict);

    const chart = document.createElement("div");
    const total = fifo.pages.length;

    [{ label: "FIFO", result: fifo }, { label: "LRU", result: lru }].forEach(({ label, result }) => {
        const row = document.createElement("div");
        row.className = "compare-row";

        const rowLabel = document.createElement("span");
        rowLabel.className = "compare-label";
        rowLabel.textContent = label;

        const track = document.createElement("div");
        track.className = "compare-track";

        const hitBar = document.createElement("div");
        hitBar.className = "compare-bar hit";
        hitBar.style.width = `${total ? (result.hits / total) * 100 : 0}%`;

        const faultBar = document.createElement("div");
        faultBar.className = "compare-bar fault";
        faultBar.style.width = `${total ? (result.faults / total) * 100 : 0}%`;

        track.appendChild(hitBar);
        track.appendChild(faultBar);

        const stats = document.createElement("span");
        stats.className = "compare-stats";
        stats.textContent = `${result.hits} hits · ${result.faults} faults · ${result.hitRate} hit ratio`;

        row.appendChild(rowLabel);
        row.appendChild(track);
        row.appendChild(stats);
        chart.appendChild(row);
    });

    compareBody.appendChild(chart);
}

function handleRun(type) {
    const parsed = validateInputs();
    if (!parsed) {
        return;
    }

    const { frameCount, pages } = parsed;

    if (type === "fifo" || type === "both") {
        const fifoResult = runFIFO(frameCount, pages);
        lastResults.fifo = fifoResult;
        renderResult(fifoResult, fifoSelectors);
    }

    if (type === "lru" || type === "both") {
        const lruResult = runLRU(frameCount, pages);
        lastResults.lru = lruResult;
        renderResult(lruResult, lruSelectors);
    }

    if (type === "both") {
        renderCompare();
        setActiveTab("compare");
        showMessage(`Both algorithms complete — FIFO: ${lastResults.fifo.faults} faults · LRU: ${lastResults.lru.faults} faults.`);
    } else if (type === "fifo") {
        renderCompare();
        setActiveTab("fifo");
        showMessage(`FIFO complete — ${pages.length} references, ${lastResults.fifo.faults} faults, ${lastResults.fifo.hits} hits.`);
    } else {
        renderCompare();
        setActiveTab("lru");
        showMessage(`LRU complete — ${pages.length} references, ${lastResults.lru.faults} faults, ${lastResults.lru.hits} hits.`);
    }
}

function resetAll() {
    frameCountInput.value = "";
    referenceStringInput.value = "";
    clearFieldErrors();
    clearMessage();
    lastResults.fifo = null;
    lastResults.lru = null;

    const emptyState = (text) => `<div class="empty-state">${text}</div>`;

    [fifoSelectors, lruSelectors].forEach((selectors, index) => {
        const label = index === 0 ? "FIFO" : "LRU";
        const noun = index === 0 ? "queue" : "stack";
        selectors.faults.textContent = "–";
        selectors.hits.textContent = "–";
        selectors.hitRate.textContent = "–";
        selectors.faultRate.textContent = "–";
        selectors.faultsSummary.textContent = "–";
        selectors.hitsSummary.textContent = "–";
        selectors.meta.textContent = "No run yet.";
        selectors.frameTableWrap.innerHTML = emptyState(`Run ${label} to generate the frame table.`);
        selectors.timelineWrap.innerHTML = emptyState(`Run ${label} to see the ${noun} after every step.`);
    });

    renderCompare();
    setActiveTab("fifo");
}

frameCountInput.value = 3;
referenceStringInput.value = "7 0 1 2 0 3 0 4";
setActiveTab("fifo");
