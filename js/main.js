document.addEventListener('DOMContentLoaded', function() {
    const cutoffScores = {
        "AMC 10A": 1194.5,
        "AMC 10B": 11105,
        "AMC 12A": 1176.5,
        "AMC 12B": 1188.5
    };

    const AMO_CATEGORIES = {
        "AMO Normal Kidbee": true,
        "AMO Normal Senior": true,
        "AMO Open Kidbee": true,
        "AMO Open Senior": true
    };

    let tempFirstName, tempLastName, tempFullName, tempEmail, tempDob, tempCategory, tempResult, tempCertificates, tempMedal, tempCountry, tempYear;
    let lookupRound = "finals";
    function resetTempVariables() {
        tempFirstName = null;
        tempLastName = null;
        tempFullName = null;
        tempEmail = null;
        tempDob = null;
        tempCategory = null;
        tempResult = null;
        tempCertificates = [];
        tempMedal = null;
        tempCountry = null;
        tempYear = null;
    }

    const loadingOverlay2 = document.getElementById('loadingOverlay2');


    const viewResult = document.getElementById('button1'); // Finals result lookup
    const viewPrelim = document.getElementById('buttonPrelim'); // Preliminary result lookup
    const downloadCert = document.getElementById('button2'); // download cert.

    const downloadContainer = document.getElementById('downloadContainer');
    const downloadOverlay = document.getElementById('downloadOverlay');
    if (downloadOverlay) downloadOverlay.style.display = 'none';
    if (downloadContainer) downloadContainer.style.display = 'none';

    const progressBar = document.getElementById('downloadBar');
    const categorySelect = document.getElementById('categorySelect');
    const countrySelect = document.getElementById('countrySelect');

    /*get result modal box elements*/
    const emailBox = document.getElementById('emailBox');
    const closeBox = document.getElementById('closeBox');
    const submitEmail = document.getElementById('submitEmail');

    /*error box*/
    const errorBox = document.getElementById('errorModal');
    const closeErrorBox = document.getElementById('closeError');
    const errorText = document.getElementById('errorText');

    if (categorySelect) {
        categorySelect.addEventListener('change', function() {
            if (this.value) {
                this.style.color = '#000';
            } else {
                this.style.color = '#999';
            }
        });
    }

    if (countrySelect) {
        countrySelect.addEventListener('change', function() {
            if (this.value) {
                this.style.color = '#000';
            } else {
                this.style.color = '#999';
            }
        });
    }

    function getDirectDriveLink(shareLink) {
        const match = shareLink.match(/\/d\/(.*?)\//);
        return match ? `https://drive.google.com/uc?export=download&id=${match[1]}` : shareLink;
    }

    const headerMessage = document.getElementById('headerMessage');
    function setEmailSubmitLabel() {
        if (!submitEmail || !headerMessage) return;
        submitEmail.textContent =
            headerMessage.textContent === "Download Your Certificate!" ? "Download" : "Submit";
    }
    function openLookup(round, title) {
        lookupRound = round;
        if (headerMessage) headerMessage.textContent = title;
        setEmailSubmitLabel();
        if (emailBox) emailBox.style.display = 'flex';
    }

    function splitFullName(fullName) {
        const parts = String(fullName || "").trim().split(/\s+/).filter(Boolean);
        if (parts.length <= 1) return { firstName: parts[0] || "", lastName: parts[0] || "" };
        return { firstName: parts.slice(0, -1).join(" "), lastName: parts[parts.length - 1] };
    }

    window.openAmoDownloadModal = function (prefill) {
        if (!emailBox) return;
        lookupRound = "finals";
        if (headerMessage) headerMessage.textContent = "Download Your Certificate!";
        setEmailSubmitLabel();
        emailBox.style.display = "flex";
        const data = prefill || {};
        const names = splitFullName(data.fullName || "");
        const firstNameEl = document.getElementById("firstNameInput");
        const lastNameEl = document.getElementById("lastNameInput");
        if (firstNameEl && data.firstName) firstNameEl.value = data.firstName;
        else if (firstNameEl) firstNameEl.value = names.firstName;
        if (lastNameEl && data.lastName) lastNameEl.value = data.lastName;
        else if (lastNameEl) lastNameEl.value = names.lastName;
        if (countrySelect && data.country) {
            countrySelect.value = data.country;
            countrySelect.style.color = "#000";
        }
        if (categorySelect && data.category) {
            categorySelect.value = data.category;
            categorySelect.style.color = "#000";
        }
        const yearSelect = document.getElementById("yearSelect");
        if (yearSelect && data.year) yearSelect.value = String(data.year);
    };
    if (viewResult) {
        viewResult.addEventListener('click', function() {
            openLookup("finals", "Check Your Result!");
        });
    }
    if (viewPrelim) {
        viewPrelim.addEventListener('click', function() {
            openLookup("preliminary", "Check Your Preliminary Result!");
        });
    }

    // CLOSE MODAL BUTTON FOR RESULT/CERTIFICATE
    function closeEmailModal() {
        if (!emailBox) return;
        emailBox.style.display = 'none';
        document.getElementById("categorySelect").selectedIndex = 0;
        document.getElementById("categorySelect").style.color = "#999";
        document.getElementById("countrySelect").selectedIndex = 0;
        document.getElementById("countrySelect").style.color = "#999";
        const yearSelect = document.getElementById("yearSelect");
        if (yearSelect) yearSelect.value = "2026";
        setEmailSubmitLabel();
    }
    if (closeBox) closeBox.addEventListener('click', closeEmailModal);
    const closeEmailModalBtn = document.getElementById('closeEmailModal');
    if (closeEmailModalBtn) {
        closeEmailModalBtn.addEventListener('click', closeEmailModal);
    }

        if (downloadCert) {
        downloadCert.addEventListener('click', function() {
            lookupRound = "finals";
            if (headerMessage) headerMessage.textContent = "Download Your Certificate!";
            setEmailSubmitLabel();
            if (emailBox) emailBox.style.display = 'flex';
        });
    }

    // SPINNER FUNCTIONS / ANIMATIONS. DONT TOUCH!
    function showSpinner() {
        loadingOverlay2.style.display = 'flex';
        const spinner = loadingOverlay2.querySelector('.spinner');
        spinner.style.display = 'flex'; 
        requestAnimationFrame(() => {
            loadingOverlay2.classList.add('active'); // smooth fade in
        });
    }
    function hideSpinnerKeepBackground() {
        const spinner = loadingOverlay2.querySelector('.spinner');
        spinner.style.display = 'none'; 
    }
    function resetSpinner() {
        loadingOverlay2.style.display = 'none';
        loadingOverlay2.classList.remove('active');
        const spinner = loadingOverlay2.querySelector('.spinner');
        if (spinner) {
            spinner.style.display = 'none';
        }
        void loadingOverlay2.offsetWidth; 
    }


    function fetchWithTimeout(url, options = {}, timeout = 6000) {
        return Promise.race([
            fetch(url, options),
            new Promise((_, reject) =>
                setTimeout(() => reject(new Error("timeout")), timeout)
            )
        ]);
    }

    const amoApiBase = () =>
        (typeof window.AMO_API_BASE === "string" && window.AMO_API_BASE) ||
        "https://competition-backend-1-zd68.onrender.com";

    function keepBackendAwake() {
        setInterval(() => {
            fetch(amoApiBase() + "/health")
            .then(res => {
                if (res.ok) console.log("✅ Backend ping successful");
                else console.warn("⚠️ Backend ping returned error:", res.status);
            })
            .catch(err => console.error("⚠️ Ping failed:", err));
        }, 5 * 60 * 1000); // 10 minutes
    }

        // Call it once when page loads
    keepBackendAwake();

    // FETCH STUDENT INFO FROM BACKEND RENDER
    function selectedYear() {
        const yearSelect = document.getElementById('yearSelect');
        const value = yearSelect ? String(yearSelect.value) : '';
        return value === '2025' || value === '2026' ? Number(value) : null;
    }

    function certificateList(student) {
        const links = Array.isArray(student && student.certificates)
            ? student.certificates.filter(function (link) {
                return typeof link === 'string' && link.trim();
            })
            : [];
        return Array.from(new Set(links));
    }

    const PRELIM_CATEGORY = {
        "AMO Normal Kidbee": "NK",
        "AMO Open Kidbee": "OK",
        "AMO Normal Senior": "NS",
        "AMO Open Senior": "OS"
    };
    const PRELIM_MEDAL = { G: "Gold", S: "Silver", B: "Bronze", P: "Participation" };

    function nameTokens(value) {
        return String(value || "").toLowerCase().replace(/[.,()\-]/g, " ").split(/\s+/).filter(Boolean);
    }

    function findPreliminaryStudent(firstName, lastName, category, country, year) {
        if (Number(year) !== 2026) return null;
        const code = PRELIM_CATEGORY[category];
        const typed = nameTokens(firstName + " " + lastName);
        if (!code || !typed.length) return null;
        const rows = (window.AMO_PRELIMINARY_2026_DATA || window.FINALS_2026_DATA || []).filter(function (row) {
            if (row[0] !== code || row[6] !== country) return false;
            const stored = nameTokens(row[3]);
            return typed.every(function (token) { return stored.indexOf(token) !== -1; });
        });
        if (!rows.length) return null;
        rows.sort(function (a, b) { return Number(b[7]) - Number(a[7]); });
        const row = rows[0];
        return {
            fullName: row[3],
            category: category,
            country: country,
            year: 2026,
            result: row[7],
            medal: PRELIM_MEDAL[row[1]] || "",
            certificates: []
        };
    }

    async function updateStudentInfo(firstName, lastName, dob, email, category, country, year) {
        if (lookupRound === "preliminary") {
            const student = findPreliminaryStudent(firstName, lastName, category, country, year);
            if (!student) {
                resetTempVariables();
                return null;
            }
            tempFirstName = firstName;
            tempLastName = lastName;
            tempFullName = student.fullName;
            tempEmail = email;
            tempDob = dob;
            tempCategory = student.category;
            tempResult = student.result;
            tempCertificates = [];
            tempMedal = student.medal;
            tempCountry = student.country;
            tempYear = student.year;
            return;
        }
        const data = {
            firstName: firstName,
            lastName: lastName,
            country: country,
            category: category,
            year: year
        };
        try {
            const response = await fetchWithTimeout(
                amoApiBase() + "/check-amo-result",
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(data)
                },
                6000 // timeout after 6 seconds
            );
            const result = await response.json();

            if (result.success && result.student) {
                const student = result.student;
                tempFirstName    = student.firstName;
                tempLastName     = student.lastName;
                tempFullName     = student.fullName;
                tempEmail        = student.email || email;
                tempDob          = student.dob || dob;
                tempCategory     = student.category;
                tempResult       = student.result;
                tempCertificates = certificateList(student);
                tempMedal        = student.medal;
                tempCountry      = student.country;
                tempYear         = student.year || year;
            } else {
                resetTempVariables();
                return null;
            }
        } catch (err) {
            errorText.textContent = "Server not responding. Please try again.";
            return null;
        }
    }



    /* CHECK RESULT / DOWNLOAD CERTIFICATE SUBMIT BUTTON */
    if (submitEmail) submitEmail.addEventListener('click', function() {
        /* VIEW RESULT */
        if(headerMessage.textContent === "Check Your Result!") {
            const firstName = capitalize(document.getElementById('firstNameInput').value.trim());
            const lastName = capitalize(document.getElementById('lastNameInput').value.trim());
            const dob = document.getElementById('dobInput').value;
            const email = document.getElementById('emailInput').value.trim();

            const categorySelect = document.getElementById('categorySelect');
            const selectedCategory = categorySelect.value;
            const countrySelect = document.getElementById('countrySelect');
            const selectedCountry = countrySelect.value;

            if (!firstName) {
                showSpinner();
                setTimeout(() => {
                    hideSpinnerKeepBackground();
                    loadingOverlay2.style.display = 'none';
                    errorBox.style.display = 'flex';
                    errorText.textContent = "Please enter your first name.";
                }, 2000);
                closeErrorBox.addEventListener('click', function() {
                    errorBox.style.display = 'none';
                    resetSpinner();
                });
                return;
            }
            if (!lastName) {
                showSpinner();
                setTimeout(() => {
                    hideSpinnerKeepBackground();
                    loadingOverlay2.style.display = 'none';
                    errorBox.style.display = 'flex';
                    errorText.textContent = "Please enter your last name.";
                }, 2000);
                closeErrorBox.addEventListener('click', function() {
                    errorBox.style.display = 'none';
                    resetSpinner();
                });
                return;
            }
            if (!dob && !email) {
                showSpinner();
                setTimeout(() => {
                    hideSpinnerKeepBackground();
                    loadingOverlay2.style.display = 'none';
                    errorBox.style.display = 'flex';
                    errorText.textContent = "Please enter your birth date or email.";
                }, 2000);
                closeErrorBox.addEventListener('click', function() {
                    errorBox.style.display = 'none';
                    resetSpinner();
                });
                return;
            }
            if(!selectedCountry) {
                showSpinner();
                setTimeout(() => {
                    hideSpinnerKeepBackground();
                    loadingOverlay2.style.display = 'none';
                    errorBox.style.display = 'flex';
                    errorText.textContent = "Please select a listed country.";
                }, 2000);
                closeErrorBox.addEventListener('click', function() {
                    errorBox.style.display = 'none';
                    resetSpinner();
                });
                return;
            }
            if(!selectedCategory || !AMO_CATEGORIES[selectedCategory]) {
                showSpinner();
                setTimeout(() => {
                    hideSpinnerKeepBackground();
                    loadingOverlay2.style.display = 'none';
                    errorBox.style.display = 'flex';
                    errorText.textContent = "Please select a listed category.";
                }, 2000);
                closeErrorBox.addEventListener('click', function() {
                    errorBox.style.display = 'none';
                    resetSpinner();
                });
                return;
            }
            const year = selectedYear();
            if (!year) {
                showSpinner();
                setTimeout(() => {
                    hideSpinnerKeepBackground();
                    loadingOverlay2.style.display = 'none';
                    errorBox.style.display = 'flex';
                    errorText.textContent = "Please select a year.";
                }, 2000);
                closeErrorBox.addEventListener('click', function() {
                    errorBox.style.display = 'none';
                    resetSpinner();
                });
                return;
            }
            
            
            async function showResult() {
                try {
                    resetTempVariables();
                    resetSpinner();
                    showSpinner();

                    await updateStudentInfo(firstName, lastName, dob, email, selectedCategory, selectedCountry, year);

                    if(errorText.textContent === "Server not responding. Please try again.") {
                        showSpinner();
                        setTimeout(() => {
                            hideSpinnerKeepBackground();
                            loadingOverlay2.style.display = 'none';
                            errorBox.style.display = 'flex';
                            errorText.textContent = "Unable to find contestant.";
                        }, 2000);
                        closeErrorBox.addEventListener('click', function() {
                            errorBox.style.display = 'none';
                        });
                    } else if (tempCategory === null) {
                        showSpinner();
                        setTimeout(() => {
                            hideSpinnerKeepBackground();
                            loadingOverlay2.style.display = 'none';
                            errorBox.style.display = 'flex';
                            errorText.textContent = "Unable to find contestant.";
                        }, 2000);
                        closeErrorBox.addEventListener('click', function() {
                            errorBox.style.display = 'none';
                        });
                        return;
                    } else {
                        setTimeout(() => {
                            hideSpinnerKeepBackground();
                            loadingOverlay2.style.display = 'none';
                            document.getElementById('emailBox').style.display = 'none';

                            showResultModal();

                            categorySelect.selectedIndex = 0;
                            categorySelect.style.color = '#999';
                            
                        }, 1500);
                        document.querySelector('.close-result').addEventListener('click', () => {
                            document.getElementById('resultBox').style.display = 'none';
                            emailBox.style.display = 'none';
                        });
                    }
                } catch (err) {
                    return;
                }
            }
            showResult();
        
        
        /* DOWNLOAD CERTIFICATE*/
        } else {
            const firstName = capitalize(document.getElementById('firstNameInput').value.trim());
            const lastName = capitalize(document.getElementById('lastNameInput').value.trim());
            const dob = document.getElementById('dobInput').value;
            const email = document.getElementById('emailInput').value.trim();

            const categorySelect = document.getElementById('categorySelect');
            const selectedCategory = categorySelect.value;
            const countrySelect = document.getElementById('countrySelect');
            const selectedCountry = countrySelect.value;

            if (!firstName) {
                showSpinner();
                setTimeout(() => {
                    hideSpinnerKeepBackground();
                    loadingOverlay2.style.display = 'none';
                    errorBox.style.display = 'flex';
                    errorText.textContent = "Please enter your given first name.";
                }, 2000);
                closeErrorBox.addEventListener('click', function() {
                    errorBox.style.display = 'none';
                    resetSpinner();
                });
                return;
            }
            if (!lastName) {
                showSpinner();
                setTimeout(() => {
                    hideSpinnerKeepBackground();
                    loadingOverlay2.style.display = 'none';
                    errorBox.style.display = 'flex';
                    errorText.textContent = "Please enter your given last name.";
                }, 2000);
                closeErrorBox.addEventListener('click', function() {
                    errorBox.style.display = 'none';
                    resetSpinner();
                });
                return;
            }
            if (!dob && !email) {
                showSpinner();
                setTimeout(() => {
                    hideSpinnerKeepBackground();
                    loadingOverlay2.style.display = 'none';
                    errorBox.style.display = 'flex';
                    errorText.textContent = "Please enter your birth date or email.";
                }, 2000);
                closeErrorBox.addEventListener('click', function() {
                    errorBox.style.display = 'none';
                    resetSpinner();
                });
                return;
            }
            if(!selectedCountry) {
                showSpinner();
                setTimeout(() => {
                    hideSpinnerKeepBackground();
                    loadingOverlay2.style.display = 'none';
                    errorBox.style.display = 'flex';
                    errorText.textContent = "Please select a listed country.";
                }, 2000);
                closeErrorBox.addEventListener('click', function() {
                    errorBox.style.display = 'none';
                    resetSpinner();
                });
                return;
            }
            if(!selectedCategory || !AMO_CATEGORIES[selectedCategory]) {
                showSpinner();
                setTimeout(() => {
                    hideSpinnerKeepBackground();
                    loadingOverlay2.style.display = 'none';
                    errorBox.style.display = 'flex';
                    errorText.textContent = "Please select a listed category.";
                }, 2000);
                closeErrorBox.addEventListener('click', function() {
                    errorBox.style.display = 'none';
                    resetSpinner();
                });
                return;
            }
            const year = selectedYear();
            if (!year) {
                showSpinner();
                setTimeout(() => {
                    hideSpinnerKeepBackground();
                    loadingOverlay2.style.display = 'none';
                    errorBox.style.display = 'flex';
                    errorText.textContent = "Please select a year.";
                }, 2000);
                closeErrorBox.addEventListener('click', function() {
                    errorBox.style.display = 'none';
                    resetSpinner();
                });
                return;
            }

            async function download() {
                try {
                    resetTempVariables();
                    resetSpinner();
                    showSpinner();

                    await updateStudentInfo(firstName, lastName, dob, email, selectedCategory, selectedCountry, year);

                    if(errorText.textContent === "Server not responding. Please try again.") {
                        showSpinner();
                        setTimeout(() => {
                            hideSpinnerKeepBackground();
                            loadingOverlay2.style.display = 'none';
                            errorBox.style.display = 'flex';
                            errorText.textContent = "Unable to find contestant.";
                        }, 2000);
                        closeErrorBox.addEventListener('click', function() {
                            errorBox.style.display = 'none';
                            loadingOverlay2.classList.remove('active');
                        });
                    } else if (!tempCertificates.length || tempCategory === null) {
                        showSpinner();
                        setTimeout(() => {
                            hideSpinnerKeepBackground();
                            loadingOverlay2.style.display = 'none';
                            errorBox.style.display = 'flex';
                            errorText.textContent = "Certificate has not released yet.";
                        }, 2000);
                        closeErrorBox.addEventListener('click', function() {
                            errorBox.style.display = 'none';
                            loadingOverlay2.classList.remove('active');
                        });
                    } else {
                        setTimeout(() => {
                            hideSpinnerKeepBackground();
                            loadingOverlay2.style.display = 'none';
                            downloadCertificate();
                        }, 2000);
                    }
                } catch (err) {
                    return;
                } 
            };
            download();
        }
        
    });

    // CLOSE BUTTON FOR ALL ERROR MODALS
    const closeErrorEl = document.getElementById('closeError');
    if (closeErrorEl) {
        closeErrorEl.addEventListener('click', function() {
            const errorModal = document.getElementById('errorModal');
            if (errorModal) errorModal.style.display = 'none';
        });
    }

    function capitalizeFullName(name) {
        if (!name) return ""; // handle empty or undefined

        return name
            .split(" ")                    // split into words
            .filter(word => word.length)   // remove extra spaces
            .map(word => word[0].toUpperCase() + word.slice(1).toLowerCase()) // capitalize
            .join(" ");                    // join back into a string
    }

    

    // SHOW RESULT / 150 MODAL
    function showResultModal() {
        const modal = document.getElementById('resultBox');
        const name = document.getElementById('resultName');
        const messageText = document.getElementById('resultMessage');
        const scoreText = document.getElementById('resultText');
        const congratulationMessage = document.getElementById('resultCongratulation');

        
        if(tempMedal === 'Gold') {
            congratulationMessage.textContent = 'Congratulation for achieving GOLD!';

        } else if (tempMedal === 'Silver') {
            congratulationMessage.textContent = 'Congratulation for achieving SILVER!';

        } else if (tempMedal === 'Bronze') {
            congratulationMessage.textContent = 'Congratulation for achieving BRONZE!';

        } else if (tempMedal === 'Honorable Mention') {
            congratulationMessage.textContent = 'Congratulation for achieving HONORABLE MENTION!';

        } else if (tempMedal === 'Participation') {
            congratulationMessage.textContent = 'Thank you for participating in the AMO Finals.';

        } else if (tempMedal) {
            congratulationMessage.textContent = 'Congratulation for achieving ' + String(tempMedal).toUpperCase() + '!';

        } else {
            congratulationMessage.textContent = 'Thank you for participating in the AMO Finals.';
        }

        if (tempResult === null || tempResult === undefined || tempResult === '') {
            scoreText.textContent = '';
        } else {
            scoreText.textContent = tempResult + ' / 100';
        }

        name.textContent = capitalize(tempFullName);

        messageText.textContent = 'Category: ' + tempCategory + (tempYear ? ' · ' + tempYear : '');
        const certLink = document.getElementById('openCertLink');
        const certWrap = document.getElementById('downloadLink');
        if (certWrap) certWrap.style.display = tempCertificates.length ? '' : 'none';
        if (certLink) {
            certLink.textContent = tempCertificates.length > 1
                ? 'Download your certificates!'
                : 'Download your certificate!';
        }
        modal.style.display = 'flex';

        setTimeout(function () {
            if (typeof fireResultConfetti === 'function') {
                fireResultConfetti();
            }
        }, 120);
    };

    // FORMAT NAME
    function capitalize(name) {
        if (!name) return '';
        return name.toLowerCase().replace(/\b\w/g, char => char.toUpperCase());
    }


    
    // LINK FROM RESULT MODAL TO DOWNLOAD CERTIFICATE MODAL
    const openCertLink = document.getElementById("openCertLink");
    if (openCertLink) {
        openCertLink.addEventListener("click", function(event) {
            event.preventDefault();
            resetSpinner();
            const resultBox = document.getElementById("resultBox");
            if (resultBox) resultBox.style.display = "none";
            headerMessage.textContent = "Download Your Certificate!";
            setEmailSubmitLabel();
            document.getElementById("emailBox").style.display = "flex";
            loadingOverlay2.style.display = 'none';
        });
    }

    /* ENQUIRY MODAL SET UP */
    document.querySelector("#enquiryModal .close-modal").onclick = function() {
        document.getElementById("enquiryForm").reset();
        document.getElementById("enquiryModal").style.display = "none";
    }


    /* EMAILJS FUNCTION */
    function sendEnquiryEmail() {
        let parms = {
            name: document.getElementById("enquiryName").value,
            email: document.getElementById("enquiryEmail").value,
            category: document.getElementById("enquiryCategory").value,
            message: document.getElementById("enquiryMessage").value
        };
        emailjs.send("service_btpe0sq", "template_hkzn2pc", parms);
        event.preventDefault();
        
    }

    // SUBMIT & SEND ENQUIRY
    document.getElementById("enquirySubmit").addEventListener("click", function(event) {
        const form = document.getElementById("enquiryForm");

        if (!form.checkValidity()) {
            event.preventDefault();
            form.reportValidity();
            return;
        } else {
            submitEnquiry();
        }     
    });


    /* CLOSE MODALS CLICKING OUTSIDE SET UP */
    window.addEventListener("click", function(event) {
        const modal = document.getElementById("resultBox");
        if (event.target === modal) {
            modal.style.display = "none";
        }
    });
    window.addEventListener("click", function(event) {
        const modal = document.getElementById("certBox");
        if (event.target === modal) {
            modal.style.display = "none";
        }
    });
    window.addEventListener("click", function(event) {
        const modal = document.getElementById("emailBox");
        if (event.target === modal) {
            modal.style.display = "none";
        }
    });
    window.addEventListener("click", function(event) {
        const modal = document.getElementById("errorModal");
        if (event.target === modal) {
            modal.style.display = "none";
            resetSpinner();
        }
    });
    window.addEventListener("click", function(event) {
        const modal = document.getElementById("enquiryModal");
        if (event.target === modal) {
            modal.style.display = "none";
        }
    });



    /* DOWNLOAD CERTIFICATE WITH PROGRESS BAR */
    function downloadCertificate() {
        const scrollY = window.scrollY;
        downloadOverlay.classList.add('cert-download');
        downloadOverlay.style.display = 'flex';
        downloadContainer.style.display = 'flex';
        const message = document.getElementById('downloadLabel');
        message.textContent = "Downloading...";

        progressBar.style.width = '0%'; // reset

        requestAnimationFrame(() => {
            window.scrollTo(0, scrollY);
        });

        let progress = 0;
        const interval = setInterval(() => {
            progress += Math.random() * 5; // uneven progress for realism
            if (progress >= 100) {
                progress = 100;
                setTimeout(() => {
                    message.textContent = "Download Complete!";
                }, 300);
                progress = 100;
                clearInterval(interval);

                tempCertificates.forEach(function (url, index) {
                    window.setTimeout(function () {
                        const link = document.createElement('a');
                        link.href = getDirectDriveLink(url);
                        link.target = '_blank';
                        link.rel = 'noopener';
                        link.download = tempCertificates.length > 1
                            ? 'Certificate-' + (index + 1) + '.pdf'
                            : 'Certificate.pdf';
                        document.body.appendChild(link);
                        link.click();
                        link.remove();
                    }, index * 400);
                });

                setTimeout(() => {
                    downloadOverlay.style.display = "none";
                    downloadOverlay.classList.remove('cert-download');
                    downloadContainer.style.display = "none";
                    message.textContent = "";
                    emailBox.style.display = 'none';
                    document.getElementById("categorySelect").selectedIndex = 0;
                    document.getElementById("categorySelect").style.color = "#999";
                    window.scrollTo(0, scrollY);
                }, 3800);
            }
            progressBar.style.width = progress + '%';
        }, 200); // update every 200ms
    }


    function submitEnquiry() {
        sendEnquiryEmail();
        downloadOverlay.classList.remove('cert-download');
        downloadOverlay.style.display = 'flex';
        downloadContainer.style.display = 'flex';
        const message = document.getElementById('downloadLabel');
        message.textContent = "Submitting enquiry...";

        progressBar.style.width = '0%'; // reset

        let progress = 0;
        const interval = setInterval(() => {
            progress += Math.random() * 5; // uneven progress for realism
            if (progress >= 100) {
                setTimeout(() => {
                    message.textContent = "We have received your enquiry!";
                }, 300);
                progress = 100;
                clearInterval(interval);
                
                setTimeout(() => {
                    downloadOverlay.style.display = "none";
                    downloadContainer.style.display = "none";
                    message.textContent = "";
                    document.getElementById("enquiryModal").style.display = "none";
                    document.getElementById("enquiryMessage").value = "";
                }, 2000);
            }
            progressBar.style.width = progress + '%';
        }, 200); // update every 200ms
    }


});