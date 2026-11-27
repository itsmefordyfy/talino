import unittest

from pronunciation import for_speech


class PronunciationTest(unittest.TestCase):
    def test_faq(self):
        self.assertEqual(for_speech('Read the FAQ and the FAQs.'), "Read the F.A.Q and the F.A.Q's.")
        self.assertEqual(for_speech('FAQ-1: hours'), 'F.A.Q-1: hours')

    def test_roi(self):
        self.assertEqual(for_speech('Work out the ROI first.'), 'Work out the R.O.I first.')

    def test_am_only_in_clock_times(self):
        self.assertEqual(for_speech('at 9 AM and 7:30 AM and 6AM'), 'at 9 A.M and 7:30 A.M and 6A.M')
        self.assertEqual(for_speech('Room AM-12 at 9 PM'), 'Room AM-12 at 9 PM')
        self.assertEqual(for_speech('I AM here'), 'I AM here')

    def test_va(self):
        self.assertEqual(for_speech('a VA and two VAs'), "a V.A and two V.A's")
        self.assertEqual(for_speech('VAT and AVA'), 'VAT and AVA')

    def test_analytics_terms(self):
        self.assertEqual(for_speech('Power BI and BI tools'), 'Power B.I and B.I tools')
        self.assertEqual(for_speech('MAE and MAPE'), 'M.A.E and M.A.P.E')
        self.assertEqual(for_speech('the IQR and two IQRs'), "the I.Q.R and two I.Q.R's")
        self.assertEqual(for_speech('CAC and AOV and AA'), 'C.A.C and A.O.V and A.A')
        self.assertEqual(for_speech('SUMIF, SUMIFS, AVERAGEIF and CORREL'), 'SUM-IF, SUM-IFS, AVERAGE-IF and COR-REL')
        self.assertEqual(for_speech('COUNTIF and BIG'), 'COUNTIF and BIG')

    def test_one_word_stays_one_word(self):
        text = 'The FAQ at 9 AM costs ROI to a VA, a BI MAE and SUMIFS.'
        self.assertEqual(len(for_speech(text).split()), len(text.split()))


if __name__ == '__main__':
    unittest.main()
