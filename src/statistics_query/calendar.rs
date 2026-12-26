use chrono::{Datelike, Days, Months, NaiveDate as Date};

use super::Error;

#[derive(Clone, Copy)]
pub enum Period {
    Last7,
    Last30,
    Last90,
    Fixed(Date, Date),
    All,
}

#[derive(Clone, Copy, Default, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Grain {
    #[default]
    Day,
    Week,
    Month,
}

#[derive(Debug, PartialEq, Eq, Clone, Copy, serde::Serialize)]
pub struct Interval {
    pub start: Date,
    pub end: Date,
}

impl Interval {
    pub fn contains(self, day: Date) -> bool {
        (self.start..=self.end).contains(&day)
    }

    pub(super) fn include(range: &mut Option<Self>, day: Date) {
        let span = range.get_or_insert(Self {
            start: day,
            end: day,
        });
        span.start = span.start.min(day);
        span.end = span.end.max(day);
    }
}

impl Period {
    pub(super) fn resolve(self, today: Date) -> Result<Option<Interval>, Error> {
        let days = match self {
            Self::All => return Ok(None),
            Self::Fixed(start, end) => {
                return if start <= end {
                    Ok(Some(Interval { start, end }))
                } else {
                    Err(Error::InvalidRange)
                }
            }
            Self::Last7 => 7,
            Self::Last30 => 30,
            Self::Last90 => 90,
        };
        let start = today
            .checked_sub_days(Days::new(days - 1))
            .ok_or(Error::InvalidRange)?;
        Ok(Some(Interval { start, end: today }))
    }
}

impl Grain {
    // Both dates are within the resolved range. Count boundaries rather than
    // stepping from the start, even for a page near the end of a long range.
    pub(super) fn index(self, start: Date, day: Date) -> usize {
        let days = (day - start).num_days() as usize;
        match self {
            Self::Day => days,
            Self::Week => (days + start.weekday().num_days_from_monday() as usize) / 7,
            Self::Month => {
                ((day.year() - start.year()) * 12 + day.month() as i32 - start.month() as i32)
                    as usize
            }
        }
    }

    fn boundary(self, start: Date, index: usize) -> Option<Date> {
        if index == 0 {
            return Some(start);
        }
        match self {
            Self::Day => start.checked_add_days(Days::new(index as u64)),
            Self::Week => start.checked_add_days(Days::new(
                index as u64 * 7 - u64::from(start.weekday().num_days_from_monday()),
            )),
            Self::Month => start
                .with_day(1)?
                .checked_add_months(Months::new(index as u32)),
        }
    }

    pub(super) fn interval(self, range: Interval, index: usize) -> Result<Interval, Error> {
        let start = self
            .boundary(range.start, index)
            .ok_or(Error::InvalidRange)?;
        let end = self
            .boundary(range.start, index + 1)
            .and_then(|next| next.pred_opt())
            .unwrap_or(range.end)
            .min(range.end);
        Ok(Interval { start, end })
    }
}
