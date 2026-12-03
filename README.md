FIFO & LRU Page Replacement Simulator

A browser-based teaching tool for visualizing how the FIFO (First-In First-Out) and LRU (Least Recently Used) page replacement algorithms behave on a given reference string. Enter a frame count and a sequence of page references, run one or both algorithms, and step through the frame table and timeline to see exactly when and why each hit or fault happens.

Features
Run FIFO, LRU, or both on the same inputs with one click.
Frame table — shows the contents of every frame after each reference, with hits and faults color-coded.
Step-by-step timeline — a card per reference showing the queue (FIFO) or stack (LRU) state at that moment.
Live stats — total hits, total faults, hit ratio, and fault ratio for each algorithm.
Fair comparisons only — the Compare tab only shows a FIFO vs. LRU chart when both were run on the same frame count and reference string. If they don't match, you'll see exactly which inputs each one actually used instead of a misleading chart.
Input validation — reference strings must be all numbers or all letters (not mixed), frame count must be a positive whole number, and both are capped to sane sizes so the tables stay readable.
Light/dark theme toggle, with automatic detection of your system preference.
Example chips — one-click sample inputs (numeric and letter-based) to try the simulator instantly.
Files
File	Purpose
index.html	Page structure — input panel, legend, tabs (Sheet A/B/C), and result panels.
style.css	All styling, including the light/dark theme variables.
script.js	All simulation logic, validation, rendering, and UI behavior.
Getting Started

No build step or dependencies — it's plain HTML/CSS/JS.

Download/clone the three files (index.html, style.css, script.js) into the same folder.
Open index.html in any modern browser.
Enter a frame count and a reference string, or click one of the example chips.
Click Run both, Run FIFO, or Run LRU.
How to Use
Number of frames — a positive whole number (currently capped at 12).
Reference string — space-separated entries, all numbers or all letters (e.g. 7 0 1 2 0 3 0 4 or A B C A B D A B C D). Capped at 60 entries.
Click a run button. The matching sheet (Sheet A = FIFO, Sheet B = LRU) opens automatically and shows:
Total faults / hits / hit ratio / fault ratio
The frame table across every step
A step-by-step timeline card for each reference
Click Run both (or run the other algorithm afterward with the same inputs) to unlock Sheet C · Compare, which charts hits/faults side by side and calls out which algorithm performed better.
Reset clears all inputs and results back to their empty state.
Algorithm Notes
FIFO evicts whichever page has been resident the longest, regardless of how often it's been used. The timeline's top slot shows the newest arrival; the bottom shows what evicts next (oldest arrival).
LRU evicts whichever page has gone the longest without being referenced. Every hit moves that page back to the top. The timeline's top slot shows the most recently used page; the bottom shows what evicts next (least recently used).
Validation Rules
Input	Rule
Frame count	Whole number, 1–12
Reference string	All numeric tokens or all alphabetic tokens — not mixed
Reference string length	Up to 60 entries

Invalid input is flagged inline under the relevant field without running the simulation.

Notes on Comparisons

The Compare tab remembers the exact frame count and reference string used for each algorithm's last run. If you change the inputs and run only one algorithm, the stored result for the other algorithm becomes "stale" relative to the new inputs — the Compare tab will detect this mismatch and show you what each one actually ran with, instead of charting them against each other.
