import { useSearchParams } from 'react-router-dom';
import LoanEnquiry from '../components/LoanEnquiry';
import PageHero from '../components/PageHero';
import { LOAN_CATEGORIES } from '../data/siteData';

const ALL_LOAN_NAMES = LOAN_CATEGORIES.flatMap((cat) => cat.loans.map((loan) => loan.name));

export default function ApplyPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const serviceParam = searchParams.get('service');

  const selectedService =
    ALL_LOAN_NAMES.find((name) => name.toLowerCase() === serviceParam?.toLowerCase()) ||
    ALL_LOAN_NAMES[0];

  const handleServiceChange = (nextService) => {
    setSearchParams({ service: nextService }, { replace: true });
  };

  return (
    <>
      <PageHero
        eyebrow="Apply for Loan"
        title="Quick Loan Enquiry"
        subtitle="Share your basic details and our team will call you back."
        breadcrumb="Apply for Loan"
      />

      <LoanEnquiry
        selectedService={selectedService}
        onServiceChange={handleServiceChange}
      />
    </>
  );
}
