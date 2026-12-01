// About Project page.
import { AppLayout } from '@/components/AppLayout';
import {
  CapIcon,
  HandIcon,
  TabIcon,
  BoxIcon,
  ShieldIcon,
  EyeIcon,
  InfoIcon,
} from '@/components/Icons';

const features = [
  {
    name: 'Easy-Open Cap Detection',
    description:
      'Identifies bottle caps and closures, analyzing their size, shape, gripping surface, and grooves to assess how easy they appear to grip and turn.',
    Icon: CapIcon,
  },
  {
    name: 'Grip Detection',
    description:
      'Analyzes the packaging surface, width, indentations, and ergonomic contours to determine how easy it is to hold securely.',
    Icon: HandIcon,
  },
  {
    name: 'Opening Tab Detection',
    description:
      'Identifies opening tabs on medicine strips and blister packs, evaluating their size, position, and accessibility.',
    Icon: TabIcon,
  },
  {
    name: 'Packaging Shape Analysis',
    description:
      'Assesses the overall physical shape, edges, corners, and stability to determine handling convenience.',
    Icon: BoxIcon,
  },
  {
    name: 'One-Handed Use Assessment',
    description:
      'Estimates whether the packaging can be handled with one hand based on visible grip support, size, and opening mechanism.',
    Icon: HandIcon,
  },
  {
    name: 'Physical Accessibility Score',
    description:
      'A weighted overall score out of 100, calculated independently in Python from individual feature results.',
    Icon: ShieldIcon,
  },
];

export function AboutPage() {
  return (
    <AppLayout>
      <div className="max-w-4xl">
        <div className="mb-8 mt-2 lg:mt-0">
          <h1 className="text-3xl font-bold text-navy-700">About MedAccess</h1>
          <p className="text-lg text-teal-600 mt-2 font-medium">
            Making Medicine Packaging More Accessible
          </p>
        </div>

        {/* What is MedAccess */}
        <section className="bg-white rounded-2xl border border-gray-100 p-6 mb-6">
          <h2 className="text-xl font-semibold text-navy-700 mb-3 flex items-center gap-2">
            <InfoIcon size={20} className="text-teal-600" />
            What is MedAccess?
          </h2>
          <p className="text-sm text-gray-600 leading-relaxed">
            MedAccess is an AI-powered web application that analyzes photographs
            of medicine packaging and evaluates how physically accessible the
            packaging appears to be. It uses Google Gemini Vision to understand
            the visual content of the image and a custom Python scoring module to
            calculate an independent, weighted accessibility score. The project is
            an MCA-level academic demonstration of how modern AI, cloud
            infrastructure, and thoughtful design can come together to address a
            real-world healthcare equity problem.
          </p>
        </section>

        {/* Why accessibility matters */}
        <section className="bg-white rounded-2xl border border-gray-100 p-6 mb-6">
          <h2 className="text-xl font-semibold text-navy-700 mb-3">
            Why Packaging Accessibility Matters
          </h2>
          <p className="text-sm text-gray-600 leading-relaxed mb-3">
            For millions of people, opening medicine packaging is a daily
            struggle. Elderly individuals, people with arthritis, and those with
            limited hand mobility often find caps, tabs, and blister packs
            difficult or painful to open. When packaging is hard to open, people
            may delay medication, skip doses, or resort to unsafe workarounds.
          </p>
          <p className="text-sm text-gray-600 leading-relaxed">
            Accessible packaging is not just a convenience issue &mdash; it is a
            healthcare equity issue. By making it easier to analyze and improve
            packaging design, MedAccess aims to raise awareness and support more
            inclusive design decisions.
          </p>
        </section>

        {/* Who benefits */}
        <section className="bg-white rounded-2xl border border-gray-100 p-6 mb-6">
          <h2 className="text-xl font-semibold text-navy-700 mb-3">Who Benefits</h2>
          <ul className="space-y-2 text-sm text-gray-600">
            <li className="flex items-start gap-2">
              <span className="text-teal-600 mt-1">&bull;</span>
              <span><strong>Elderly users</strong> who experience reduced grip strength and dexterity.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-teal-600 mt-1">&bull;</span>
              <span><strong>People with disabilities</strong> affecting hand or finger mobility.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-teal-600 mt-1">&bull;</span>
              <span><strong>Pharmaceutical packaging designers</strong> seeking to improve accessibility.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-teal-600 mt-1">&bull;</span>
              <span><strong>Healthcare professionals and caregivers</strong> assessing packaging for patients.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-teal-600 mt-1">&bull;</span>
              <span><strong>Researchers and educators</strong> studying inclusive design.</span>
            </li>
          </ul>
        </section>

        {/* Six features */}
        <section className="mb-6">
          <h2 className="text-xl font-semibold text-navy-700 mb-4">The Six Features</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {features.map(({ name, description, Icon }) => (
              <div
                key={name}
                className="bg-white rounded-2xl border border-gray-100 p-5"
              >
                <div className="flex items-start gap-3 mb-2">
                  <div className="w-10 h-10 rounded-lg bg-navy-50 text-navy-600 flex items-center justify-center shrink-0">
                    <Icon size={20} />
                  </div>
                  <h3 className="font-semibold text-navy-700 text-sm pt-1">{name}</h3>
                </div>
                <p className="text-sm text-gray-600 leading-relaxed">{description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How AI works */}
        <section className="bg-white rounded-2xl border border-gray-100 p-6 mb-6">
          <h2 className="text-xl font-semibold text-navy-700 mb-3 flex items-center gap-2">
            <EyeIcon size={20} className="text-teal-600" />
            How AI Image Analysis Works
          </h2>
          <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
            <p>
              When you upload a medicine packaging photograph, the image is sent
              from the React frontend to a Python FastAPI backend. The backend
              validates the image using Pillow and OpenCV, then sends the actual
              image to Google Gemini Vision &mdash; a multimodal AI model capable
              of understanding image content.
            </p>
            <p>
              Gemini analyzes the photograph and returns structured JSON
              containing assessments for all six accessibility features. Each
              assessment includes a detection status, an accessibility score
              (when assessable), visual observations, reasoning, a confidence
              level, and an improvement recommendation.
            </p>
            <p>
              Importantly, the final overall accessibility score is{' '}
              <strong>not</strong> taken from Gemini. A separate Python scoring
              module independently calculates the weighted score using only
              applicable, assessable features. This keeps the scoring logic
              transparent, testable, and independent of the AI model.
            </p>
          </div>
        </section>

        {/* Inclusive design */}
        <section className="bg-navy-50 rounded-2xl border border-navy-100 p-6">
          <h2 className="text-xl font-semibold text-navy-700 mb-3">
            The Importance of Inclusive Packaging Design
          </h2>
          <p className="text-sm text-gray-600 leading-relaxed">
            Inclusive design means creating products that as many people as
            possible can use without special adaptation. In the context of
            medicine packaging, this means caps that can be opened with limited
            grip strength, tabs that are easy to find and lift, and shapes that
            are comfortable to hold with one hand. MedAccess does not replace
            physical usability testing &mdash; it provides a fast, accessible
            first-pass analysis that can help designers, researchers, and
            healthcare professionals identify potential accessibility issues
            early and make more informed, inclusive decisions.
          </p>
        </section>
      </div>
    </AppLayout>
  );
}
