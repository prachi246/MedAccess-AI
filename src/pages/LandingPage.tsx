// Landing page / homepage.
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import {
  CapIcon,
  HandIcon,
  TabIcon,
  BoxIcon,
  ShieldIcon,
  CheckIcon,
} from '@/components/Icons';

const features = [
  {
    name: 'Easy-Open Cap Detection',
    description:
      'Detects bottle caps and evaluates their grip-friendly design for users with limited hand strength.',
    Icon: CapIcon,
  },
  {
    name: 'Grip Detection',
    description:
      'Analyzes surfaces, indentations, and contours that help users hold the packaging securely.',
    Icon: HandIcon,
  },
  {
    name: 'Opening Tab Detection',
    description:
      'Identifies opening tabs on strips and blister packs and evaluates their accessibility.',
    Icon: TabIcon,
  },
  {
    name: 'Packaging Shape Analysis',
    description:
      'Assesses the overall shape, edges, corners, and handling convenience of the packaging.',
    Icon: BoxIcon,
  },
  {
    name: 'One-Handed Use Assessment',
    description:
      'Estimates whether the packaging can be handled with one hand based on visual cues.',
    Icon: HandIcon,
  },
  {
    name: 'Physical Accessibility Score',
    description:
      'A weighted overall score out of 100, calculated independently in Python from feature results.',
    Icon: ShieldIcon,
  },
];

const steps = [
  {
    number: '1',
    title: 'Upload a Photo',
    description: 'Take or upload a photograph of medicine packaging.',
  },
  {
    number: '2',
    title: 'Select Packaging Type',
    description: 'Choose the type: bottle, blister pack, strip, box, or other.',
  },
  {
    number: '3',
    title: 'AI Analysis',
    description: 'Gemini Vision analyzes six accessibility features from the image.',
  },
  {
    number: '4',
    title: 'Get Your Report',
    description: 'View scores, recommendations, and download a PDF report.',
  },
];

export function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-navy-50 to-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 lg:py-24">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-teal-50 text-teal-700 text-xs font-medium mb-4">
                <ShieldIcon size={14} />
                AI-Powered Accessibility Analysis
              </div>
              <h1 className="text-4xl lg:text-5xl font-bold text-navy-700 leading-tight">
                Making Medicine Packaging More Accessible
              </h1>
              <p className="mt-5 text-lg text-gray-600 leading-relaxed">
                MedAccess uses AI image analysis to evaluate how physically
                accessible medicine packaging is for elderly people, people
                with disabilities, and people with limited hand mobility.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/signup"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-navy-600 text-white font-medium hover:bg-navy-700 transition-colors"
                >
                  Get Started
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-navy-200 text-navy-700 font-medium hover:bg-navy-50 transition-colors"
                >
                  Login
                </Link>
              </div>
            </div>
            <div className="relative">
              <div className="aspect-square max-w-md mx-auto rounded-3xl bg-gradient-to-br from-navy-100 to-teal-50 p-8 flex items-center justify-center">
                <div className="grid grid-cols-2 gap-4 w-full">
                  {features.slice(0, 4).map(({ name, Icon }) => (
                    <div
                      key={name}
                      className="bg-white rounded-2xl p-5 shadow-sm flex flex-col items-center gap-2 text-center"
                    >
                      <div className="w-10 h-10 rounded-full bg-navy-50 text-navy-600 flex items-center justify-center">
                        <Icon size={20} />
                      </div>
                      <span className="text-xs font-medium text-navy-700 leading-tight">
                        {name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-navy-700">Six Core Features</h2>
          <p className="mt-3 text-gray-600">
            Every analysis evaluates exactly these six accessibility dimensions.
          </p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map(({ name, description, Icon }) => (
            <div
              key={name}
              className="bg-white rounded-2xl border border-gray-100 p-6 hover:shadow-md transition-shadow"
            >
              <div className="w-12 h-12 rounded-xl bg-navy-50 text-navy-600 flex items-center justify-center mb-4">
                <Icon size={24} />
              </div>
              <h3 className="font-semibold text-navy-700 mb-2">{name}</h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                {description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="bg-gray-50 py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-navy-700">How It Works</h2>
            <p className="mt-3 text-gray-600">
              From photo to report in four simple steps.
            </p>
          </div>
          <div className="grid md:grid-cols-4 gap-6">
            {steps.map(({ number, title, description }) => (
              <div key={number} className="relative">
                <div className="w-12 h-12 rounded-full bg-navy-600 text-white text-lg font-bold flex items-center justify-center mb-4">
                  {number}
                </div>
                <h3 className="font-semibold text-navy-700 mb-1">{title}</h3>
                <p className="text-sm text-gray-600 leading-relaxed">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Accessibility Matters */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-3xl font-bold text-navy-700 mb-4">
              Why Physical Accessibility Matters
            </h2>
            <p className="text-gray-600 leading-relaxed mb-4">
              For millions of people, opening medicine packaging is a daily
              challenge. Elderly users, people with arthritis, and those with
              limited hand mobility often struggle with caps, tabs, and grips
              that most of us take for granted.
            </p>
            <p className="text-gray-600 leading-relaxed mb-6">
              When packaging is hard to open, people may delay medication, skip
              doses, or resort to unsafe workarounds. Accessible packaging
              design is a healthcare equity issue.
            </p>
            <div className="space-y-3">
              {[
                'Supports independent medication management',
                'Reduces medication non-adherence',
                'Promotes inclusive design awareness',
              ].map((point) => (
                <div key={point} className="flex items-center gap-3">
                  <div className="w-5 h-5 rounded-full bg-green-100 text-green-600 flex items-center justify-center shrink-0">
                    <CheckIcon size={12} />
                  </div>
                  <span className="text-sm text-gray-700">{point}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-navy-50 rounded-2xl p-8">
            <div className="space-y-6">
              <div>
                <div className="text-3xl font-bold text-navy-700">54%</div>
                <p className="text-sm text-gray-600 mt-1">
                  of adults over 65 report difficulty opening medicine
                  packaging.
                </p>
              </div>
              <div>
                <div className="text-3xl font-bold text-navy-700">1 in 4</div>
                <p className="text-sm text-gray-600 mt-1">
                  people globally live with some form of disability that may
                  affect hand mobility.
                </p>
              </div>
              <div>
                <div className="text-3xl font-bold text-navy-700">30%</div>
                <p className="text-sm text-gray-600 mt-1">
                  improvement in medication adherence can come from accessible
                  packaging design.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-navy-600 py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Start Analyzing Packaging Today
          </h2>
          <p className="text-navy-100 mb-8">
            Create a free account and run your first accessibility analysis in
            minutes.
          </p>
          <Link
            to="/signup"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-lg bg-white text-navy-700 font-semibold hover:bg-gray-100 transition-colors"
          >
            Get Started
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
