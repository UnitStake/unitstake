import { useEffect, useRef } from 'react';
import classes from './MainPageTotalAmount.module.css';

// Split-flap ("airport board") animation for the total amount.
// - Starts once, when the number is at least half visible.
// - Plays once per page load: scrolling or coming back to the main page
//   inside the site does not replay it; only a reload does.
// - Takes exactly TOTAL_MS; every tile lands on its digit at the same moment.
// - Digits are drawn with CSS ::before (data-ch), so the page text that
//   crawlers read holds only the real number (the visually hidden label).

const TOTAL_MS = 1500;
const MAX_WAVE_MS = 320; // delay between the first and the last tile

let playedThisPageLoad = false;

const isDigit = (ch) => ch >= '0' && ch <= '9';

const Tile = ({ ch, tileRef }) => (
    <span
        className={classes.digit}
        ref={tileRef}
        data-target={ch}
        aria-hidden="true"
    >
        <span className={`${classes.half} ${classes.top}`} data-ch={ch} />
        <span className={`${classes.half} ${classes.bottom}`} data-ch={ch} />
        <span
            className={`${classes.half} ${classes.top} ${classes.flapTop}`}
            data-ch={ch}
        />
        <span
            className={`${classes.half} ${classes.bottom} ${classes.flapBottom}`}
            data-ch={ch}
        />
    </span>
);

const SplitFlapDigits = ({ text }) => {
    const containerRef = useRef(null);
    const tileRefs = useRef([]);
    const chars = [...text];

    useEffect(() => {
        const digitCount = [...text].filter(isDigit).length;
        const tiles = tileRefs.current.slice(0, digitCount).filter(Boolean);
        const container = containerRef.current;
        const reduceMotion = window.matchMedia?.(
            '(prefers-reduced-motion: reduce)'
        ).matches;
        if (
            playedThisPageLoad ||
            reduceMotion ||
            !tiles.length ||
            !container ||
            !('IntersectionObserver' in window)
        ) {
            return undefined;
        }

        const n = tiles.length;
        const wave = n > 1 ? Math.min(40, MAX_WAVE_MS / (n - 1)) : 0;
        const flapNominal = 70;

        // Plan per tile: when it starts, how many flaps, how long each flap is.
        const plans = tiles.map((el, i) => {
            const target = Number(el.dataset.target);
            const startAt = i * wave;
            const steps = Math.max(
                1,
                Math.floor((TOTAL_MS - startAt) / flapNominal)
            );
            return {
                el,
                halves: el.children, // staticTop, staticBottom, flapTop, flapBottom
                startAt,
                steps,
                flapMs: (TOTAL_MS - startAt) / steps,
                from: (((target - steps) % 10) + 10) % 10,
                shown: -1,
            };
        });

        const setChars = (p, cur, next) => {
            const [sTop, sBottom, fTop, fBottom] = p.halves;
            sTop.dataset.ch = next;
            sBottom.dataset.ch = cur;
            fTop.dataset.ch = cur;
            fBottom.dataset.ch = next;
        };
        const setFlaps = (p, topDeg, bottomDeg, shade) => {
            const [, , fTop, fBottom] = p.halves;
            fTop.style.transform = `rotateX(${topDeg}deg)`;
            fTop.style.setProperty('--shade', shade);
            fBottom.style.transform = `rotateX(${bottomDeg}deg)`;
        };

        // Show the starting digits right away (still off screen).
        plans.forEach((p) => {
            setChars(p, String(p.from), String(p.from));
            setFlaps(p, 0, 90, 0);
        });

        let rafId = 0;
        let t0 = 0;
        const frame = (now) => {
            if (!t0) t0 = now;
            const t = now - t0;
            let running = false;
            for (const p of plans) {
                const local = t - p.startAt;
                if (local < 0) {
                    running = true;
                    continue;
                }
                const k = Math.floor(local / p.flapMs); // flap number
                if (k >= p.steps) {
                    if (p.shown !== p.steps) {
                        const last = String((p.from + p.steps) % 10);
                        setChars(p, last, last);
                        setFlaps(p, 0, 90, 0);
                        p.shown = p.steps;
                    }
                    continue;
                }
                running = true;
                const cur = (p.from + k) % 10;
                if (p.shown !== k) {
                    setChars(p, String(cur), String((cur + 1) % 10));
                    p.shown = k;
                }
                const u = (local - k * p.flapMs) / p.flapMs; // 0..1 inside a flap
                if (u < 0.5) {
                    const a = (u / 0.5) ** 2; // ease-in: the flap falls
                    setFlaps(p, -90 * a, 90, 0.45 * a);
                } else {
                    const b = 1 - (1 - (u - 0.5) / 0.5) ** 2; // ease-out: it lands
                    setFlaps(p, -90, 90 * (1 - b), 0);
                }
            }
            if (running) rafId = requestAnimationFrame(frame);
        };

        const io = new IntersectionObserver(
            (entries) => {
                if (!entries[0].isIntersecting || playedThisPageLoad) return;
                playedThisPageLoad = true;
                io.disconnect();
                rafId = requestAnimationFrame(frame);
            },
            { threshold: 0.5 }
        );
        io.observe(container);

        return () => {
            io.disconnect();
            cancelAnimationFrame(rafId);
            // If the visitor leaves mid-animation, the next mount shows the
            // final number (playedThisPageLoad is already true).
        };
    }, [text]);

    let tileIndex = 0;
    return (
        <span className={classes.totalAmount} ref={containerRef}>
            <span className={classes.srOnly}>{text}</span>
            {chars.map((ch, index) => {
                if (!isDigit(ch)) {
                    return (
                        <span
                            key={index}
                            className={classes.comma}
                            data-ch={ch}
                            aria-hidden="true"
                        />
                    );
                }
                const i = tileIndex++;
                return (
                    <Tile
                        key={index}
                        ch={ch}
                        tileRef={(el) => {
                            tileRefs.current[i] = el;
                        }}
                    />
                );
            })}
        </span>
    );
};

export default SplitFlapDigits;
