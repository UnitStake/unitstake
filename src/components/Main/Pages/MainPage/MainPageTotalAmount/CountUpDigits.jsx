import { useEffect, useRef } from 'react';
import classes from './MainPageTotalAmount.module.css';

// Count-up animation for the total amount: the number grows fast from $0
// and slows down before it stops on the amount from the admin panel.
// - Starts once, when the number is at least half visible.
// - Plays once per page load: scrolling or coming back to the main page
//   inside the site does not replay it; only a reload does.
// - The number of tiles is fixed (as many as the final number has), so the
//   block never changes width; leading zeros are dimmed.
// - Digits are drawn with CSS ::before (data-ch), so the page text that
//   crawlers read holds only the real number (the visually hidden label).

const DURATION_MS = 1800;

let playedThisPageLoad = false;

const isDigit = (ch) => ch >= '0' && ch <= '9';
const easeOut = (t) => 1 - (1 - t) ** 4; // fast start, slows before stopping

const CountUpDigits = ({ text, value }) => {
    const containerRef = useRef(null);
    const chars = [...text];

    useEffect(() => {
        const container = containerRef.current;
        const target = Number(value);
        const reduceMotion = window.matchMedia?.(
            '(prefers-reduced-motion: reduce)'
        ).matches;
        if (
            playedThisPageLoad ||
            reduceMotion ||
            !container ||
            !Number.isFinite(target) ||
            target <= 0 ||
            !('IntersectionObserver' in window)
        ) {
            return undefined;
        }

        const cells = [...container.querySelectorAll('[data-ch]')];
        const [intText, fracText = ''] = text.split('.');
        const intLen = intText.replace(/[^0-9]/g, '').length;
        const decimals = fracText.length;

        // Show value v in the same layout as the final text.
        const render = (v) => {
            const [intPart, frac = ''] = (
                decimals ? v.toFixed(decimals) : String(Math.floor(v))
            ).split('.');
            const padded = intPart.padStart(intLen, '0').slice(-intLen);
            let firstReal = padded.search(/[1-9]/);
            if (firstReal === -1) firstReal = intLen - 1; // "$0": last 0 stays bright
            let intIdx = 0;
            let fracIdx = 0;
            let inFraction = false;
            chars.forEach((finalCh, i) => {
                const cell = cells[i];
                let ch = finalCh;
                let lead = false;
                if (finalCh === '.') {
                    inFraction = true;
                } else if (inFraction) {
                    ch = frac.padEnd(decimals, '0')[fracIdx++];
                } else if (isDigit(finalCh)) {
                    ch = padded[intIdx];
                    lead = intIdx < firstReal;
                    intIdx++;
                } else {
                    lead = intIdx <= firstReal; // comma before the first real digit
                }
                if (cell.dataset.ch !== ch) cell.dataset.ch = ch;
                cell.classList.toggle(classes.lead, lead);
            });
        };

        render(0); // still off screen: $000,000,000+

        let rafId = 0;
        let t0 = 0;
        const frame = (now) => {
            if (!t0) t0 = now;
            const t = Math.min(1, (now - t0) / DURATION_MS);
            render(target * easeOut(t));
            if (t < 1) rafId = requestAnimationFrame(frame);
            else render(target);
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
            // Leaving mid-animation: the next mount shows the final number,
            // because playedThisPageLoad is already true.
        };
        // chars is derived from text
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [text, value]);

    return (
        <span className={classes.totalAmount} ref={containerRef}>
            <span className={classes.srOnly}>{text}</span>
            {chars.map((ch, index) => (
                <span
                    key={index}
                    className={isDigit(ch) ? classes.digit : classes.comma}
                    data-ch={ch}
                    aria-hidden="true"
                />
            ))}
        </span>
    );
};

export default CountUpDigits;
