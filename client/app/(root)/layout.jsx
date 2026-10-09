import React from 'react';
import Navbar from '../../components/layouts/Navbar';
import Footer from '../../components/layouts/Footer';
const Layout = ({ children }) => {
	return (
		<div>
		
			<Navbar /> 
            {children} 
            <Footer />
		</div>
	);
};
export default Layout;
