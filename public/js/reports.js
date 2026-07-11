// Fetch and display reports
async function fetchReports() {
    try {
        const response = await fetch('/api/reports');
        if (!response.ok) {
            throw new Error('Failed to fetch reports');
        }

        const reports = await response.json();
        displayReports(reports);
    } catch (error) {
        console.error('Error fetching reports:', error);
        const container = document.getElementById('reportsContainer');
        container.innerHTML = `
            <div class="col-span-full text-center py-12">
                <div class="bg-gradient-to-br from-red-500/10 to-orange-500/10 border-2 border-red-500/30 rounded-2xl p-12 backdrop-blur-sm">
                    <div class="text-6xl mb-4">⚠️</div>
                    <h3 class="text-2xl font-bold text-text-primary mb-3">Error Loading Reports</h3>
                    <p class="text-text-secondary text-lg">${error.message}</p>
                </div>
            </div>
        `;
    }
}

// Display reports
function displayReports(reports) {
    const container = document.getElementById('reportsContainer');

    if (!reports || reports.length === 0) {
        container.innerHTML = `
            <div class="col-span-full text-center py-12">
                <div class="bg-gradient-to-br from-blue-500/10 to-purple-500/10 border-2 border-blue-500/30 rounded-2xl p-12 backdrop-blur-sm">
                    <div class="text-6xl mb-4">📭</div>
                    <h3 class="text-2xl font-bold text-text-primary mb-3">No Reports Available</h3>
                    <p class="text-text-secondary text-lg">Check back soon for new research reports and analysis documents.</p>
                </div>
            </div>
        `;
        return;
    }

    container.innerHTML = reports.map(report => `
        <div class="report-card border-2 border-border-color rounded-2xl p-8 hover:border-primary relative">
            <div class="flex flex-col h-full relative z-10">
                <div class="flex-grow">
                    <div class="flex items-start justify-between mb-6">
                        <h3 class="report-title text-3xl font-bold pr-4">${report.name}</h3>
                        <span class="report-icon text-5xl">📄</span>
                    </div>
                    <p class="text-text-secondary text-base mb-8 leading-relaxed">${report.description}</p>
                </div>
                <div class="flex flex-col sm:flex-row gap-3">
                    <button 
                        onclick="viewReport('${report.fileName}', '${report.name}')" 
                        class="view-btn flex-1 bg-gradient-to-r from-indigo-600 via-purple-600 to-blue-600 text-white px-6 py-3.5 rounded-xl font-semibold hover:shadow-2xl transition-all flex items-center justify-center gap-2"
                        id="view-${report._id}">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                        </svg>
                        <span>View Report</span>
                    </button>
                    <button 
                        onclick="downloadReport('${report.fileName}', '${report.name}')" 
                        class="download-btn flex-1 bg-gradient-to-r from-pink-600 via-purple-600 to-fuchsia-600 text-white px-6 py-3.5 rounded-xl font-semibold hover:shadow-2xl transition-all flex items-center justify-center gap-2"
                        id="download-${report._id}">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
                        </svg>
                        <span>Download PDF</span>
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

// Download report as file
async function downloadReport(fileName, displayName) {
    const button = event.target;
    const originalText = button.textContent;

    try {
        button.disabled = true;
        button.textContent = '⏳ Downloading...';

        console.log('Downloading report:', fileName);

        const response = await fetch('/api/download-report', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ file_name: fileName })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'Download failed' }));
            throw new Error(errorData.message || `Server returned ${response.status}`);
        }

        // Get the PDF blob
        const blob = await response.blob();

        // Check if we actually got a PDF
        if (blob.type !== 'application/pdf') {
            throw new Error('Server did not return a PDF file');
        }

        // Create download link
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${displayName}.pdf`;
        document.body.appendChild(a);
        a.click();

        // Cleanup
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);

        button.textContent = '✅ Downloaded!';
        setTimeout(() => {
            button.textContent = originalText;
            button.disabled = false;
        }, 2000);

    } catch (error) {
        console.error('Error downloading report:', error);
        button.textContent = '❌ Failed';

        // Show error message
        alert(`Failed to download report: ${error.message}`);

        setTimeout(() => {
            button.textContent = originalText;
            button.disabled = false;
        }, 3000);
    }
}

// View report in new tab
async function viewReport(fileName, displayName) {
    const button = event.target;
    const originalText = button.textContent;

    try {
        if (button && button.tagName === 'BUTTON') {
            button.disabled = true;
            button.textContent = '⏳ Loading...';
        }

        // Navigate to dedicated pages based on seeded fileName values
        const slug = (fileName || '').toLowerCase();
        if (slug.includes('celebrity')) {
            window.location.href = '/reports/celebrity-image-recognition';
            return;
        }
        if (slug.includes('speech')) {
            window.location.href = '/reports/speech-transcription';
            return;
        }

        alert('Unknown report type: ' + displayName);
    } catch (error) {
        console.error('Error opening report:', error);
    } finally {
        if (button && button.tagName === 'BUTTON') {
            button.textContent = originalText;
            button.disabled = false;
        }
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', fetchReports);
