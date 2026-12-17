/** Injects AMO lookup / certificate modals when this page has no #emailBox (e.g. finals list). */
(function () {
    if (document.getElementById("emailBox")) return;
    document.body.insertAdjacentHTML(
        "beforeend",
        '<div id="emailBox" class="modal">' +
            '<div class="modal-content">' +
            '<span id="closeEmailModal" class="close-email">&times;</span>' +
            '<h2 id="headerMessage"></h2>' +
            '<div class="input-group name-row">' +
            '<div class="name-field"><label for="firstNameInput">First Name:</label><input type="text" id="firstNameInput" placeholder="John" required></div>' +
            '<div class="name-field"><label for="lastNameInput">Last Name:</label><input type="text" id="lastNameInput" placeholder="Smith" required></div>' +
            '<div class="name-field dob-field"><label for="dobInput">Date of Birth:</label><input type="date" id="dobInput" onkeydown="return false" required></div>' +
            "</div>" +
            '<div class="input-group"><label for="emailInput">Email Address:</label><input type="email" id="emailInput" placeholder="example@email.com" required></div>' +
            '<div class="input-group"><label for="countrySelect">Country:</label><select id="countrySelect" required>' +
            '<option value="" disabled selected hidden>Please select a country</option>' +
            '<option value="Australia">Australia</option><option value="Bangladesh">Bangladesh</option><option value="Cambodia">Cambodia</option>' +
            '<option value="India">India</option><option value="Indonesia">Indonesia</option><option value="Japan">Japan</option>' +
            '<option value="Malaysia">Malaysia</option><option value="Mongolia">Mongolia</option><option value="New Zealand">New Zealand</option>' +
            '<option value="Philippines">Philippines</option><option value="Singapore">Singapore</option><option value="Thailand">Thailand</option>' +
            "</select></div>" +
            '<div class="input-group"><label for="categorySelect">Category:</label><select id="categorySelect" required>' +
            '<option value="" disabled selected hidden>Select your category</option>' +
            '<option value="AMO Normal Kidbee">AMO Normal Kidbee</option><option value="AMO Open Kidbee">AMO Open Kidbee</option>' +
            '<option value="AMO Normal Senior">AMO Normal Senior</option><option value="AMO Open Senior">AMO Open Senior</option>' +
            "</select></div>" +
            '<div class="input-group"><label for="yearSelect">Year:</label><select id="yearSelect" required><option value="2026" selected>2026</option></select></div>' +
            '<div class="modal-buttons"><button type="button" id="submitEmail">Download</button><button type="button" id="closeBox">Cancel</button></div>' +
            "</div></div>" +
            '<div id="resultBox" class="modal" style="display:none;"><div class="modal-content result-modal-content">' +
            '<span class="close-result">&times;</span><div class="result-top"><h2 id="resultHeader">Result</h2><div id="resultMessage"></div><p id="resultText"></p></div>' +
            '<div class="result-middle"><h2 id="resultName"></h2><h2 id="resultCongratulation"></h2></div>' +
            '<p id="downloadLink"><a href="javascript:void(0)" id="openCertLink">Download your certificate!</a></p></div></div>' +
            '<div id="loadingOverlay" class="loading-overlay"><div class="spinner"></div><p id="overlayText"></p></div>' +
            '<div id="loadingOverlay2" class="loading-overlay"><div class="spinner"></div></div>' +
            '<div id="loadingOverlay3" class="loading-overlay"><div class="spinner"></div></div>' +
            '<div id="loadingOverlay4" class="loading-overlay"><div class="spinner"></div></div>' +
            '<div id="downloadOverlay"><div id="downloadContainer"><div id="downloadBarWrapper"><div id="downloadLabel"></div>' +
            '<div id="downloadBarContainer"><div id="downloadBar"></div></div></div></div></div>' +
            '<div id="certBox" class="modal" style="display:none;"></div>' +
            '<div id="errorModal" class="modal"><div class="modal-content error-content">' +
            '<span id="closeError" class="close">&times;</span><p id="errorText"></p></div></div>'
    );
})();