import own from './PartnerPageFields.module.css';

import upLoadIcon from '../../../../../assets/images/icons/upload.svg';
import imageIcon from '../../../../../assets/images/icons/imageIcon.svg';

const PartnerPageFields = ({
    classes,
    partnerName,
    fields,
    setFields,
    imageFile,
    setImageFile,
}) => {
    const update = (key) => (e) =>
        setFields((prev) => ({ ...prev, [key]: e.target.value }));

    const textArea = (key, label, hint, rows = 4, placeholder = '') => (
        <div className={`${classes.addPlatformFormIdentityField} ${own.wide}`}>
            <label htmlFor={`pp-${key}`}>{label}</label>
            <textarea
                id={`pp-${key}`}
                className={own.textarea}
                rows={rows}
                placeholder={placeholder}
                value={fields[key]}
                onChange={update(key)}
            />
            {hint && <span className={own.hint}>{hint}</span>}
        </div>
    );

    const name =
        fields.short_name?.trim() || partnerName?.trim() || '{Partner Name}';

    return (
        <>
            <h3
                className={`${classes.addPlatformFormHeader} ${classes.marginTop20}`}
            >
                Partner Page
            </h3>
            <p className={own.intro}>
                These fields fill the public partner page. Empty blocks are
                hidden on the page.
            </p>
            <div className={classes.addPlatformFormIdentity}>
                <div className={classes.addPlatformFormIdentityField}>
                    <label htmlFor="pp-clients">Clients</label>
                    <input
                        type="text"
                        id="pp-clients"
                        placeholder="150+"
                        value={fields.clients}
                        onChange={update('clients')}
                    />
                    <span className={own.hint}>
                        Shown in the 4 figures. If empty, the number of projects
                        is shown instead.
                    </span>
                </div>
                <div />
                {textArea(
                    'about',
                    'About the Partner',
                    'Separate paragraphs with an empty line. Old content blocks (below) are shown under this text.',
                    8,
                )}
            </div>

            <h3
                className={`${classes.addPlatformFormHeader} ${classes.marginTop20}`}
            >
                Our Foundation
            </h3>
            <p className={own.intro}>
                If all four fields are empty, the Our Foundation block is
                hidden. An empty field is not shown.
            </p>
            <div className={classes.addPlatformFormIdentity}>
                {textArea('mission', 'Mission')}
                {textArea('vision', 'Vision')}
                {textArea('core_values', 'Values')}
                {textArea('ethos', 'Ethos')}
            </div>

            <h3
                className={`${classes.addPlatformFormHeader} ${classes.marginTop20}`}
            >
                Partnership Block
            </h3>
            <p className={own.intro}>
                Title on the page: «UnitStake × {name} Partnership» (built from
                the partner name). If the text is empty, the block is hidden.
            </p>
            <div className={classes.addPlatformFormIdentity}>
                <div className={classes.addPlatformFormIdentityField}>
                    <label htmlFor="pp-short_name">
                        Short Name for the Title
                    </label>
                    <input
                        type="text"
                        id="pp-short_name"
                        placeholder="Brickken"
                        value={fields.short_name}
                        onChange={update('short_name')}
                    />
                    <span className={own.hint}>
                        Optional. Use it when the partner name is long, e.g.
                        «Brickken Partners» → «Brickken». If empty, the partner
                        name is used.
                    </span>
                </div>
                <div />
                {textArea('partnership_text', 'Partnership Text', null, 4)}
                <div className={classes.addPlatformFormIdentityFieldImage}>
                    <p>Partnership Image</p>
                    <label htmlFor="pp-partnership-image">
                        {imageFile ? (
                            <div
                                className={`${classes.addPlatformFormIdentityFieldImagePlaceholder} ${classes.active}`}
                            >
                                <img src={imageIcon} alt="upload" />
                                <span>{imageFile.name}</span>
                            </div>
                        ) : fields.partnership_image_url ? (
                            <div
                                className={`${classes.addPlatformFormIdentityFieldImagePlaceholder} ${classes.active}`}
                            >
                                <img src={imageIcon} alt="image" />
                                <span>Current Image Attached</span>
                            </div>
                        ) : (
                            <div
                                className={
                                    classes.addPlatformFormIdentityFieldImagePlaceholder
                                }
                            >
                                <img src={upLoadIcon} alt="upload" />
                                <span>Select an image</span>
                            </div>
                        )}
                    </label>
                    <input
                        type="file"
                        id="pp-partnership-image"
                        accept="image/*"
                        onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                                setImageFile(e.target.files[0]);
                            }
                        }}
                    />
                    {(imageFile || fields.partnership_image_url) && (
                        <button
                            type="button"
                            className={own.removeImage}
                            onClick={() => {
                                setImageFile(null);
                                setFields((prev) => ({
                                    ...prev,
                                    partnership_image_url: '',
                                }));
                            }}
                        >
                            Remove image
                        </button>
                    )}
                    <span className={own.hint}>
                        If no image is set, the standard UnitStake illustration
                        is shown.
                    </span>
                </div>
            </div>
        </>
    );
};

export default PartnerPageFields;
