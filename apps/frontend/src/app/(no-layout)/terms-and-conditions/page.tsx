import Image from "next/image";

const TermsConditions = () => {
  return (
    <>
      <header className="py-3 lg:py-5 bg-white shadow-sm relative">
        <div className="container">
          <div className="relative">
            <Image
              src="/images/logo.svg"
              width={250}
              height={30}
              alt="Logo"
              priority
              className="object-contain mx-auto"
            />
          </div>
        </div>
      </header>
      <section className="py-5 lg:py-10 bg-gray-50">
        <div className="container">
          <h1 className="text-center mb-5 lg:mb-6">Terms & Conditions</h1>

          <div>
            <h5 className="mb-3 font-semibold">What is Lorem Ipsum?</h5>
            <p className="mb-6">
              Lorem Ipsum is simply dummy text of the printing and typesetting
              industry. Lorem Ipsum has been the industry's standard dummy text
              ever since the 1500s, when an unknown printer took a galley of
              type and scrambled it to make a type specimen book. It has
              survived not only five centuries, but also the leap into
              electronic typesetting, remaining essentially unchanged. It was
              popularised in the 1960s with the release of Letraset sheets
              containing Lorem Ipsum passages, and more recently with desktop
              publishing software like Aldus PageMaker including versions of
              Lorem Ipsum.
            </p>

            <h5 className="mb-3 font-semibold">Where does it come from?</h5>
            <p className="mb-6">
              Lorem Ipsum is simply dummy text of the printing and typesetting
              industry. Lorem Ipsum has been the industry's standard dummy text
              ever since the 1500s, when an unknown printer took a galley of
              type and scrambled it to make a type specimen book. It has
              survived not only five centuries, but also the leap into
              electronic typesetting, remaining essentially unchanged. It was
              popularised in the 1960s with the release of Letraset sheets
              containing Lorem Ipsum passages, and more recently with desktop
              publishing software like Aldus PageMaker including versions of
              Lorem Ipsum.
            </p>
            <h5 className="mb-3 font-semibold">Why do we use it?</h5>
            <p className="mb-6">
              Lorem Ipsum is simply dummy text of the printing and typesetting
              industry. Lorem Ipsum has been the industry's standard dummy text
              ever since the 1500s, when an unknown printer took a galley of
              type and scrambled it to make a type specimen book. It has
              survived not only five centuries, but also the leap into
              electronic typesetting, remaining essentially unchanged. It was
              popularised in the 1960s with the release of Letraset sheets
              containing Lorem Ipsum passages, and more recently with desktop
              publishing software like Aldus PageMaker including versions of
              Lorem Ipsum.
            </p>
            <h5 className="mb-3 font-semibold">Where can I get some?</h5>
            <p className="mb-6">
              Lorem Ipsum is simply dummy text of the printing and typesetting
              industry. Lorem Ipsum has been the industry's standard dummy text
              ever since the 1500s, when an unknown printer took a galley of
              type and scrambled it to make a type specimen book. It has
              survived not only five centuries, but also the leap into
              electronic typesetting, remaining essentially unchanged. It was
              popularised in the 1960s with the release of Letraset sheets
              containing Lorem Ipsum passages, and more recently with desktop
              publishing software like Aldus PageMaker including versions of
              Lorem Ipsum.
            </p>
          </div>
        </div>
      </section>
      <footer className="text-center py-4">
        <div className="container">
          <p>©{new Date().getFullYear()} TalentCam. All rights reserved.</p>
        </div>
      </footer>
    </>
  );
};

export default TermsConditions;
