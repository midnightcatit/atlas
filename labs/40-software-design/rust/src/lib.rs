//! Lab 34: a tangled module, its layered replacement, and an order state machine.
//!
//! The tangled version does parsing, pricing, and formatting in one function, so
//! it is hard to change and hard to test in pieces. The layered version splits the
//! same work into one job per function. The state machine turns the order
//! lifecycle into legal moves, so an illegal move is refused instead of accepted.

pub const FEE_RATE: f64 = 0.001;

#[derive(Debug, Clone, PartialEq)]
pub struct Order {
    pub side: String,
    pub qty: i64,
    pub price: f64,
}

#[derive(Debug, PartialEq)]
pub struct Decision {
    pub notional: f64,
    pub fee: f64,
}

/// Parsing, validation, pricing, and formatting, all in one function.
pub fn process_line_tangled(line: &str) -> String {
    let parts: Vec<&str> = line.split(',').collect();
    if parts.len() != 3 {
        return "ERROR".to_string();
    }
    let qty: i64 = match parts[1].trim().parse() {
        Ok(v) => v,
        Err(_) => return "ERROR".to_string(),
    };
    let price: f64 = match parts[2].trim().parse() {
        Ok(v) => v,
        Err(_) => return "ERROR".to_string(),
    };
    if qty <= 0 || price <= 0.0 {
        return "ERROR".to_string();
    }
    let notional = qty as f64 * price;
    let fee = notional * FEE_RATE;
    format!(
        "{} {}@{:.2} notional={:.2} fee={:.2}",
        parts[0].trim(),
        qty,
        price,
        notional,
        fee
    )
}

/// One job: text in, a validated Order out.
pub fn parse_order(line: &str) -> Result<Order, String> {
    let parts: Vec<&str> = line.split(',').collect();
    if parts.len() != 3 {
        return Err(format!("expected 3 fields, got {}", parts.len()));
    }
    let qty: i64 = parts[1].trim().parse().map_err(|_| "quantity not an integer".to_string())?;
    let price: f64 = parts[2].trim().parse().map_err(|_| "price not a number".to_string())?;
    if qty <= 0 || price <= 0.0 {
        return Err("quantity and price must be positive".to_string());
    }
    Ok(Order {
        side: parts[0].trim().to_string(),
        qty,
        price,
    })
}

/// One job: apply the domain rules to an Order.
pub fn decide(order: &Order) -> Decision {
    let notional = order.qty as f64 * order.price;
    Decision {
        notional,
        fee: notional * FEE_RATE,
    }
}

/// One job: turn a decision into the output text.
pub fn render(order: &Order, decision: &Decision) -> String {
    format!(
        "{} {}@{:.2} notional={:.2} fee={:.2}",
        order.side, order.qty, order.price, decision.notional, decision.fee
    )
}

/// The layered pipeline: parse, decide, render.
pub fn process_line(line: &str) -> String {
    match parse_order(line) {
        Ok(order) => render(&order, &decide(&order)),
        Err(_) => "ERROR".to_string(),
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum OrderState {
    New,
    Accepted,
    Partial,
    Filled,
    Canceled,
}

/// Move to the next state, or return an error if the move is not legal.
pub fn transition(state: OrderState, event: &str) -> Result<OrderState, String> {
    use OrderState::*;
    let next = match (state, event) {
        (New, "submit") => Some(Accepted),
        (Accepted, "partial_fill") => Some(Partial),
        (Accepted, "fill") => Some(Filled),
        (Accepted, "cancel") => Some(Canceled),
        (Partial, "fill") => Some(Filled),
        (Partial, "cancel") => Some(Canceled),
        _ => None,
    };
    next.ok_or_else(|| format!("illegal move: {event} from {state:?}"))
}
