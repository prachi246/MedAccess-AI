// Footer for public pages.
import { LogoIcon } from './Icons';

export function Footer() {
  return (
    <footer className="border-t border-gray-100 bg-white mt-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-navy-600 text-white">
                <LogoIcon size={20} />
              </div>
              <span className="text-lg font-bold text-navy-700">MedAccess</span>
            </div>
            <p className="text-sm text-gray-500 leading-relaxed">
              Making Medicine Packaging More Accessible. AI-powered analysis for
              inclusive medicine packaging design.
            </p>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-navy-700 mb-3">Features</h4>
            <ul className="space-y-1.5 text-sm text-gray-500">
              <li>Easy-Open Cap Detection</li>
              <li>Grip Detection</li>
              <li>Opening Tab Detection</li>
              <li>Packaging Shape Analysis</li>
              <li>One-Handed Use Assessment</li>
              <li>Physical Accessibility Score</li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-navy-700 mb-3">Project</h4>
            <p className="text-sm text-gray-500 leading-relaxed">
              An MCA-level academic project demonstrating AI-assisted
              accessibility analysis using Google Gemini Vision, FastAPI, React,
              and Firebase.
            </p>
          </div>
        </div>
        <div className="mt-8 pt-6 border-t border-gray-100 text-center text-xs text-gray-400">
          &copy; {new Date().getFullYear()} MedAccess. Academic project. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
