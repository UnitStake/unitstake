import { useLeadNavigate } from '../../../../../utils/leadLink';
import classes from './AssetsPageHeroSection.module.css';

import graphics from '../../../../../assets/images/mainPageImages/heroSectionImg.png';
import ChecklistUnitStake from '../../../../../assets/documents/Checklist_UnitStake.pdf';

const AssetsPageHeroSection = () => {
    const toLead = useLeadNavigate('for-asset-owners');
    return (
        <section className={classes.heroSection}>
            <div className="wrapper">
                <div className={classes.heroSectionContainer}>
                    <div className={classes.heroSectionTxt}>
                        <h2>Unlock New Opportunities for Your Project</h2>
                        <p className={classes.heroSectionSecondaryTxt}>
                            UnitStake Aggregator is part of a digital ecosystem
                            that creates a unified space for projects and a
                            global investment community. Use the Aggregator to
                            present your project, showcase its potential and key
                            information, and increase its visibility globally.
                        </p>
                        <div className={classes.heroSectionBtns}>
                            <button
                                className={classes.heroSectionBtnProjects}
                                onClick={() => toLead('listing')}
                            >
                                Submit Your Project
                            </button>
                            <a
                                href={ChecklistUnitStake}
                                download={ChecklistUnitStake}
                                className={classes.heroSectionBtnPlatforms}
                            >
                                Get Free Owner Checklist
                            </a>
                        </div>
                    </div>
                    <div className={classes.heroSectionImg}>
                        <img src={graphics} alt="graphics" />
                    </div>
                </div>
            </div>
        </section>
    );
};

export default AssetsPageHeroSection;
