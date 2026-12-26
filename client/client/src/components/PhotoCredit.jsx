// Names the photographer and licence, which free photos require.
function PhotoCredit({ credit }) {
  return (
    <>
      Photo:{" "}
      <a href={credit.pageUrl} target="_blank" rel="noreferrer">{credit.author}</a>,{" "}
      {credit.licenseUrl ? (
        <a href={credit.licenseUrl} target="_blank" rel="noreferrer">{credit.license}</a>
      ) : (
        credit.license
      )}
    </>
  );
}

export default PhotoCredit;
