import dayjs from "dayjs";

const numberFormat = new Intl.NumberFormat("en-US");

export const formatPrice = (value) => `$${numberFormat.format(Math.round(Number(value) || 0))}`;

export const formatNumber = (value) => numberFormat.format(Number(value) || 0);

export const formatDate = (value) => dayjs(value).format("MMM D, YYYY");

export const capitalize = (value = "") => value.charAt(0).toUpperCase() + value.slice(1);

export const plural = (count, one, many = `${one}s`) => `${formatNumber(count)} ${count === 1 ? one : many}`;

export const formatDuration = (months) => plural(months, "Month");
