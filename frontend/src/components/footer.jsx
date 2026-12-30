const Footer = ({ children, className = '' }) => {
  return (
    <footer className={`w-full bg-gray-800 text-white p-4 ${className}`}>
      {children}
    </footer>
  );
};

export default Footer;
