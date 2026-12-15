import classes from './ShareNotice.module.css';

// Shown after "Copy share link" / "Reset link": a short confirmation, or the
// link itself to copy by hand when the browser did not allow the clipboard.
function ShareNotice({ result }) {
    if (!result?.link) return null;
    if (result.copied) {
        return <span className={classes.notice}>Link copied</span>;
    }
    return (
        <input
            className={classes.linkField}
            readOnly
            value={result.link}
            onFocus={(e) => e.target.select()}
            aria-label="Share link"
        />
    );
}

export default ShareNotice;
