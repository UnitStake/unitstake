import { NavLink } from 'react-router-dom';
import { leadLink } from '../../../utils/leadLink';
import classes from './OwnerCta.module.css';

// One quiet line for asset owners, placed below the investor content.
const OwnerCta = ({ from, text = 'Own a real-world asset? Your project can be presented to investors like this.' }) => (
    <div className="wrapper">
        <div className={classes.ownerCta}>
            <p>{text}</p>
            <NavLink to={leadLink('/for-asset-owners', { from })}>
                List Your Asset
            </NavLink>
        </div>
    </div>
);

export default OwnerCta;
