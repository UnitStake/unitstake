import { NavLink } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import ChecklistUnitStake from '../../../../assets/documents/Checklist_UnitStake.pdf';
import classes from './ThankYou.module.css';

const STEPS = [
    'Our team reviews your request and checks your project’s fit with the UnitStake investor community.',
    'We contact you by email or messenger to clarify details and schedule a call.',
    'You receive a proposal for the next steps: listing, verification or tokenization.',
];

const ThankYou = () => (
    <>
        <Helmet>
            <title>Thank You | UnitStake</title>
            <meta name="robots" content="noindex, nofollow" />
        </Helmet>
        <main className={classes.thankYouPage}>
            <div className="wrapper">
                <div className={classes.container}>
                    <h1>Thank you! Your request has been received.</h1>
                    <p className={classes.lead}>What happens next:</p>
                    <ol>
                        {STEPS.map((step) => (
                            <li key={step}>{step}</li>
                        ))}
                    </ol>
                    <div className={classes.btns}>
                        <a
                            href={ChecklistUnitStake}
                            download
                            className={classes.btnPrimary}
                        >
                            Download the Owner Checklist
                        </a>
                        <NavLink to="/projects" className={classes.btnSecondary}>
                            Explore Listed Projects
                        </NavLink>
                    </div>
                </div>
            </div>
        </main>
    </>
);

export default ThankYou;
