const Footer = () => {
  return (
    <footer className="border-t border-white/8 bg-[#0b1218] py-5 text-center">
      <div className="container">
        <p className="text-xs tracking-[0.18em] text-slate-500 uppercase">
          © {new Date().getFullYear()} Candenix
          <span className="mx-2 text-slate-700">·</span>
          All rights reserved
        </p>
      </div>
    </footer>
  );
};

export default Footer;
